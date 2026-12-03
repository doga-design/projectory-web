/**
 * Vercel Serverless Function: Website Lead Form → Pipedrive
 *
 * Receives the website's lead forms (Contact, Estimate request, footer Intro
 * deck, Partners page Apply overlay) and records each one in Pipedrive:
 *   1. drops spam (honeypot filled, filled in too fast, throwaway email,
 *      links in the name/company, or a link-stuffed message; see Spam rules)
 *   2. validates the form
 *   3. organization: reuses one with the exact company name, else creates it
 *   4. person: reuses one with the exact email (filling in a missing name,
 *      phone or organization), else creates them
 *   5. creates a lead in the Leads Inbox, with custom fields
 *   6. pins a note with the message and where the visitor came from
 *
 * If this function can't deliver (not configured, Pipedrive down, bad token),
 * the form shows an error asking the visitor to retry or email us. There is no
 * browser-side backup: a key the browser holds is public, so anyone could use
 * the old Web3Forms one to skip these spam checks.
 *
 * Environment Variables Required (Vercel project settings; never in code):
 * - PIPEDRIVE_COMPANY_DOMAIN: the "yourcompany" in yourcompany.pipedrive.com
 * - PIPEDRIVE_API_TOKEN: Pipedrive API token; new leads are owned by its user
 *
 * The custom fields in FIELDS must exist in the Pipedrive account: run
 * `npm run setup:pipedrive` (scripts/setup-pipedrive.cjs, which reads FIELDS
 * from this file) once per account.
 *
 * Routes:
 * POST /api/lead-form body { form, fields, context, elapsedMs, honeypot }
 *   → 200 { ok: true }
 *   → 400 { ok: false, code: "invalid", fieldErrors } | { code: "invalid_json" }
 *   → 405 { ok: false, code: "method_not_allowed" }
 *   → 503 { ok: false, code: "not_configured" }  (form shows an error)
 *   → 502 { ok: false, code: "pipedrive_error" }  (form shows an error)
 */

// ── Forms and custom fields ──────────────────────────────────────────────────

const FORM_LABELS = {
  contact: "Contact",
  estimate: "Estimate",
  "intro-deck": "Intro deck",
  "partner-application": "Partner application",
};

// "CTA": the Partners page banner's "Hold the Dates" opens the same form.
const PARTNER_PROGRAMS = ["Refer", "Resell", "Trade", "CTA"];
const REGISTER_A_DEAL = "Register a Deal";

// Leads share Pipedrive's deal fields. Found by name at runtime, so any account
// works once scripts/setup-pipedrive.cjs has created them.
const FIELDS = [
  {
    id: "websiteForm",
    name: "Website form",
    type: "enum",
    options: Object.values(FORM_LABELS),
  },
  {
    id: "partnerProgram",
    name: "Partner program",
    type: "enum",
    options: [...PARTNER_PROGRAMS, REGISTER_A_DEAL],
  },
  // The team's own field (Direct / Partner); the website only ever sets Partner.
  {
    id: "salesChannel",
    name: "Sales channel",
    type: "enum",
    options: ["Partner"],
  },
  // The team's own field. Estimate requests send the event date; Hold the Dates its start date.
  { id: "eventDate", name: "Event Start Date", type: "date" },
  { id: "eventEndDate", name: "Event end date", type: "date" },
  // Address type to match the "Event location" field the team already uses.
  { id: "eventLocation", name: "Event location", type: "address" },
  { id: "products", name: "Products of interest", type: "text" },
  { id: "experienceType", name: "Experience type", type: "varchar" },
  { id: "objectives", name: "Objectives", type: "text" },
  { id: "seating", name: "Seating", type: "varchar" },
  { id: "utmSource", name: "UTM source", type: "varchar" },
  { id: "utmMedium", name: "UTM medium", type: "varchar" },
  { id: "utmCampaign", name: "UTM campaign", type: "varchar" },
  { id: "landingPage", name: "Landing page", type: "varchar" },
  { id: "referrer", name: "Referrer", type: "varchar" },
  { id: "sourcePage", name: "Source page", type: "varchar" },
];

// Where the visitor came from (sent by src/lib/visitorContext.ts). Every key is
// listed in the note; keys that match a FIELDS id also fill that field.
const CONTEXT = [
  { key: "utmSource", label: "UTM source" },
  { key: "utmMedium", label: "UTM medium" },
  { key: "utmCampaign", label: "UTM campaign" },
  { key: "utmTerm", label: "UTM term" },
  { key: "utmContent", label: "UTM content" },
  { key: "sourcePage", label: "Source page" },
  { key: "landingPage", label: "Landing page" },
  { key: "referrer", label: "Referrer" },
];

// ── Spam rules ───────────────────────────────────────────────────────────────
// A match is dropped silently (the bot is told it worked) and logged with its
// reason, so a real lead caught by mistake shows up in the logs.

// Least time a person needs, from the form appearing to sending it. The footer
// form is one (often autofilled) email field; the others have several fields.
const MIN_FILL_MS = { "intro-deck": 2000 };
const DEFAULT_MIN_FILL_MS = 3000;

// Throwaway inbox services. Nobody asks for a quote from one. Subdomains match too.
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "10minutemail.com", "20minutemail.com", "discard.email", "dispostable.com",
  "emailondeck.com", "fakeinbox.com", "getnada.com", "guerrillamail.com",
  "guerrillamail.net", "guerrillamail.org", "guerrillamailblock.com",
  "maildrop.cc", "mailinator.com", "mailnesia.com", "mintemail.com",
  "mohmal.com", "mytemp.email", "sharklasers.com", "spam4.me", "tempail.com",
  "tempmail.com", "tempmail.net", "temp-mail.org", "temp-mail.io",
  "tempmailo.com", "throwawaymail.com", "trashmail.com", "trashmail.de",
  "yopmail.com", "yopmail.net",
]);

// A link in any form ("http://", "www.", forum [url] tags, HTML anchors).
const LINK_RE = /\bhttps?:\/\/|\bwww\.|\[url[=\]]|<a\s/gi;
// A real enquiry may include a site or two; three or more is link spam.
const MAX_LINKS_IN_MESSAGE = 2;

const FIELD_CACHE_MS = 10 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// ── Pipedrive API ────────────────────────────────────────────────────────────
// Auth is the x-api-token header, never a URL parameter. Persons, organizations
// and search use API v2; leads and notes use v1 (they have no v2 yet).

function getConfig() {
  const domain = (process.env.PIPEDRIVE_COMPANY_DOMAIN || "")
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\.pipedrive\.com.*$/, "");
  const token = (process.env.PIPEDRIVE_API_TOKEN || "").trim();
  return domain && token ? { domain, token } : null;
}

async function pipedrive(config, method, path, body) {
  const url = `https://${config.domain}.pipedrive.com/api${path}`;
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, {
      method,
      headers: {
        "x-api-token": config.token,
        Accept: "application/json",
        ...(body !== undefined && { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    // Rate limited: wait briefly (capped, to stay well inside the function's
    // time limit) and retry once.
    if (response.status === 429 && attempt === 1) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      continue;
    }

    const json = await response.json().catch(() => null);
    if (!response.ok || !json || json.success === false) {
      const reason = [json && json.error, json && json.error_info]
        .filter(Boolean)
        .join(" — ");
      throw new Error(
        `${method} ${path.split("?")[0]} → HTTP ${response.status} ${reason}`
      );
    }
    return json;
  }
}

async function listDealFields(config) {
  const fields = [];
  let cursor;
  do {
    const page = await pipedrive(
      config,
      "GET",
      `/v2/dealFields?limit=500${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`
    );
    fields.push(...page.data);
    cursor = page.additional_data && page.additional_data.next_cursor;
  } while (cursor);
  return fields.filter((f) => f.is_custom_field);
}

// Field keys differ per account, so they're looked up by name and cached.
let fieldCache = null;

async function getFieldMap(config) {
  if (fieldCache && Date.now() - fieldCache.at < FIELD_CACHE_MS) {
    return fieldCache.map;
  }
  const byName = new Map(
    (await listDealFields(config)).map((f) => [
      f.field_name.trim().toLowerCase(),
      f,
    ])
  );
  const map = {};
  for (const spec of FIELDS) {
    const field = byName.get(spec.name.toLowerCase());
    if (!field || field.field_type !== spec.type) continue;
    map[spec.id] = {
      key: field.field_code,
      type: field.field_type,
      options: Object.fromEntries(
        (field.options || []).map((o) => [
          String(o.label).toLowerCase(),
          Number(o.id),
        ])
      ),
    };
  }
  fieldCache = { at: Date.now(), map };
  return map;
}

/**
 * { fieldId: value } → { payload: { "<field key>": value }, unsaved }. `unsaved` names the
 * fields that had a value but nowhere to go: the Pipedrive field (or dropdown option) is
 * missing, usually because it was renamed or removed. With an empty map, every field with a
 * value is unsaved.
 */
function buildCustomFields(map, values) {
  const payload = {};
  const unsaved = [];
  for (const [id, raw] of Object.entries(values)) {
    const spec = FIELDS.find((f) => f.id === id);
    const value = Array.isArray(raw) ? raw.join(", ") : raw;
    // Context keys without a field of their own (utmTerm, utmContent) are only in the note.
    if (!spec || !value) continue;
    const field = map[id];
    if (!field) {
      unsaved.push(spec.name);
    } else if (field.type === "enum") {
      const optionId = field.options[String(value).toLowerCase()];
      if (optionId !== undefined) payload[field.key] = optionId;
      else unsaved.push(spec.name);
    } else {
      const max = field.type === "text" ? 5000 : 255;
      payload[field.key] = String(value).slice(0, max);
    }
  }
  return { payload, unsaved };
}

async function findOrCreateOrganization(config, name) {
  const found = await pipedrive(
    config,
    "GET",
    `/v2/organizations/search?term=${encodeURIComponent(name)}&fields=name&exact_match=true&limit=1`
  );
  const match = found.data.items[0] && found.data.items[0].item;
  if (match) return { id: match.id, name: match.name };
  const created = await pipedrive(config, "POST", "/v2/organizations", {
    name,
  });
  return { id: created.data.id, name: created.data.name };
}

async function findOrCreatePerson(config, { name, email, phone }, orgId) {
  const found = await pipedrive(
    config,
    "GET",
    `/v2/persons/search?term=${encodeURIComponent(email)}&fields=email&exact_match=true&limit=1`
  );
  const match = found.data.items[0] && found.data.items[0].item;
  if (match) {
    await fillMissingPersonDetails(config, match.id, { name, email, phone }, orgId);
    return { id: match.id };
  }
  const created = await pipedrive(config, "POST", "/v2/persons", {
    name,
    emails: [{ value: email, primary: true, label: "work" }],
    ...(phone && { phones: [{ value: phone, primary: true, label: "work" }] }),
    ...(orgId && { org_id: orgId }),
  });
  return { id: created.data.id };
}

// A returning person (e.g. intro deck first, contact form later) gets their
// missing name, phone and organization filled in. Values already in Pipedrive
// are never overwritten, and a failure here must never cost the lead.
async function fillMissingPersonDetails(config, id, { name, email, phone }, orgId) {
  try {
    const person = (await pipedrive(config, "GET", `/v2/persons/${id}`)).data;
    const storedName = String(person.name || "").trim().toLowerCase();
    const patch = {
      // The intro-deck form sends the email as the name; that's no better.
      ...((!storedName || storedName === email) &&
        name.toLowerCase() !== email && { name }),
      ...(phone &&
        !(person.phones || []).some((p) => p.value) && {
          phones: [{ value: phone, primary: true, label: "work" }],
        }),
      ...(orgId && !person.org_id && { org_id: orgId }),
    };
    if (Object.keys(patch).length) {
      await pipedrive(config, "PATCH", `/v2/persons/${id}`, patch);
    }
  } catch (error) {
    console.warn(`[lead-form] person details not updated: ${error.message}`);
  }
}

// ── Reading a submission ─────────────────────────────────────────────────────

const isRecord = (v) =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const strList = (v, maxItems) =>
  (Array.isArray(v) ? v : [])
    .map((item) => str(item, 100))
    .filter(Boolean)
    .slice(0, maxItems);

/** Returns why a submission looks automated, or null. */
function spamReason(body) {
  if (!isRecord(body)) return null;

  const trap =
    typeof body.honeypot === "string" ? body.honeypot.trim().toLowerCase() : "";
  if (trap) {
    // Autofill and password managers sometimes copy a value the person typed
    // (usually their email) into hidden inputs. Only a value that appears
    // nowhere else in the form counts as a bot.
    const typed = Object.values(isRecord(body.fields) ? body.fields : {})
      .filter((v) => typeof v === "string")
      .map((v) => v.trim().toLowerCase());
    if (!typed.includes(trap)) return "honeypot";
  }

  // Measured by the browser itself, so a wrong visitor clock can't matter.
  const elapsed = Number(body.elapsedMs);
  const minFill = MIN_FILL_MS[body.form] ?? DEFAULT_MIN_FILL_MS;
  if (!Number.isFinite(elapsed) || elapsed < minFill) return "too fast";

  const fields = isRecord(body.fields) ? body.fields : {};

  const domain = str(fields.email, 254).toLowerCase().split("@")[1] || "";
  const disposable = [...DISPOSABLE_EMAIL_DOMAINS].find(
    (d) => domain === d || domain.endsWith(`.${d}`)
  );
  // The domain of a throwaway service isn't personal data, so it can be logged.
  if (disposable) return `disposable email (${disposable})`;

  // People don't put links in their name; spam bots do. A company field may
  // legitimately hold "www.acme.com", so only full URLs and link tags count there.
  const countLinks = (v) => (str(v, 5000).match(LINK_RE) || []).length;
  const companyHasUrl = /\bhttps?:\/\/|\[url[=\]]|<a\s/i.test(str(fields.company, 200));
  if (countLinks(fields.name) || companyHasUrl) {
    return "link in name or company";
  }
  if (countLinks(fields.message) > MAX_LINKS_IN_MESSAGE) {
    return "too many links in message";
  }

  return null;
}

/** Validates the form. Returns { submission } or { fieldErrors }. */
function readSubmission(body) {
  if (!isRecord(body) || !FORM_LABELS[body.form] || !isRecord(body.fields)) {
    return { fieldErrors: { form: "Unknown form." } };
  }
  const { form, fields } = body;
  const errors = {};

  const email = str(fields.email, 254).toLowerCase();
  if (!EMAIL_RE.test(email)) errors.email = "Please enter a valid email.";
  // The footer intro-deck form only asks for an email; Pipedrive needs a name.
  const name = form === "intro-deck" ? email : str(fields.name, 120);
  if (!name) errors.name = "Please enter your name.";

  const message = str(fields.message, 5000);
  if (!message && form === "contact") {
    errors.message = "Please enter a message.";
  }

  let program;
  if (form === "partner-application") {
    program = PARTNER_PROGRAMS.find((p) => p === fields.program);
    if (!program) errors.program = "Please pick a program.";
  } else if (form === "contact" && fields.source === "register-deal") {
    // The Partners page "Register a Deal" link adds ?source=register-deal.
    program = REGISTER_A_DEAL;
  }

  const isDate = (v) => DATE_RE.test(v) && !Number.isNaN(Date.parse(v));
  const eventDate = str(fields.eventDate, 10);
  if (eventDate && !isDate(eventDate)) {
    errors.eventDate = "Please enter a valid date.";
  }
  const eventEndDate = str(fields.eventEndDate, 10);
  if (eventEndDate && !isDate(eventEndDate)) {
    errors.eventEndDate = "Please enter a valid end date.";
  } else if (eventEndDate && eventDate && eventEndDate < eventDate) {
    // YYYY-MM-DD strings sort in date order.
    errors.eventEndDate = "The end date can't be before the start date.";
  }

  if (Object.keys(errors).length) return { fieldErrors: errors };

  const finder = isRecord(fields.finder) ? fields.finder : {};
  const context = {};
  if (isRecord(body.context)) {
    for (const { key } of CONTEXT) {
      const value = str(body.context[key], 500);
      if (value) context[key] = value;
    }
  }

  return {
    submission: {
      form,
      person: { name, email, phone: str(fields.phone, 40) },
      company: str(fields.company, 120),
      program,
      message,
      eventDate,
      eventEndDate,
      eventLocation: str(fields.eventLocation, 200),
      products: strList(fields.products, 30),
      experience: strList(finder.type, 10),
      objectives: strList(finder.objectives, 20),
      seating: strList(finder.seating, 10),
      context,
    },
  };
}

// ── What gets written to Pipedrive ───────────────────────────────────────────

function leadTitle(s, orgName) {
  const who = orgName || s.person.name;
  if (s.form === "estimate") {
    return `Estimate request — ${s.person.name} (${s.eventDate || "date TBD"})`;
  }
  if (s.form === "intro-deck") return `Intro deck request — ${s.person.email}`;
  if (s.form === "partner-application") {
    return `Partner application (${s.program}) — ${who}`;
  }
  if (s.program === REGISTER_A_DEAL) return `Deal registration — ${who}`;
  return `Contact form — ${who}`;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Note HTML. Every value is escaped; empty sections are left out. `unsaved` (field names) adds
 * a closing warning, so the team sees on the lead itself when a field stopped being filled.
 */
function noteHtml(s, unsaved) {
  const intro = {
    contact:
      s.program === REGISTER_A_DEAL
        ? "Deal registration submitted through the website contact form."
        : "Contact form submitted on the website.",
    estimate: "Estimate request submitted on the website.",
    "intro-deck":
      "Requested the Projectory intro deck from the website footer.",
    "partner-application": "Partner application submitted on the website.",
  }[s.form];

  const sections = [
    { heading: "Message", body: s.message },
    {
      heading: "Details",
      items: [
        // Also on the linked person; repeated so the note reads on its own.
        // The intro-deck form uses the email as the name, so it isn't listed twice.
        ["Name", s.person.name !== s.person.email && s.person.name],
        ["Email", s.person.email],
        ["Partner program", s.program],
        ["Phone", s.person.phone],
        ["Company", s.company],
      ],
    },
    {
      heading: "Event",
      items: [
        [s.eventEndDate ? "Start date" : "Date", s.eventDate],
        ["End date", s.eventEndDate],
        ["Location", s.eventLocation],
      ],
    },
    {
      heading: "Products they picked",
      items: s.products.map((p) => ["Product", p]),
    },
    {
      heading: "Product Finder answers",
      items: [
        ["Experience", s.experience.join(", ")],
        ["Objectives", s.objectives.join(", ")],
        ["Seating", s.seating.join(", ")],
      ],
    },
    {
      heading: "Where they came from",
      items: CONTEXT.map(({ key, label }) => [label, s.context[key]]),
    },
    {
      heading: "Not saved to Pipedrive fields",
      body: unsaved.length
        ? `${unsaved.join(", ")}\nA field may have been renamed or removed in Pipedrive. The details are in this note; please let the website team know.`
        : "",
    },
  ];

  const html = [`<p>${escapeHtml(intro)}</p>`];
  for (const section of sections) {
    const items = (section.items || []).filter(([, value]) => value);
    if (!section.body && items.length === 0) continue;
    html.push(`<p><b>${escapeHtml(section.heading)}</b></p>`);
    if (section.body) {
      html.push(`<p>${escapeHtml(section.body).replace(/\n/g, "<br>")}</p>`);
    }
    if (items.length) {
      const list = items.map(
        ([k, v]) => `<li>${escapeHtml(k)}: ${escapeHtml(v)}</li>`
      );
      html.push(`<ul>${list.join("")}</ul>`);
    }
  }
  return html.join("");
}

/** Values for FIELDS, by id. */
function fieldValues(s) {
  return {
    ...s.context,
    websiteForm: FORM_LABELS[s.form],
    partnerProgram: s.program,
    // Partner applications and deal registrations; other forms leave it to the team.
    salesChannel: s.program && "Partner",
    eventDate: s.eventDate,
    eventEndDate: s.eventEndDate,
    eventLocation: s.eventLocation,
    products: s.products,
    experienceType: s.experience,
    objectives: s.objectives,
    seating: s.seating,
  };
}

// ── Handler ──────────────────────────────────────────────────────────────────

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, code: "method_not_allowed" });
  }

  let body;
  try {
    // Vercel parses JSON onto req.body; reading it throws on malformed JSON.
    body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ ok: false, code: "invalid_json" });
  }

  // Bots get a normal-looking success so they learn nothing.
  const spam = spamReason(body);
  if (spam) {
    const form = FORM_LABELS[body.form] ? body.form : "unknown";
    console.warn(`[lead-form] dropped as spam (${spam}) form=${form}`);
    return res.status(200).json({ ok: true });
  }

  const { submission, fieldErrors } = readSubmission(body);
  if (fieldErrors) {
    return res.status(400).json({ ok: false, code: "invalid", fieldErrors });
  }

  const config = getConfig();
  if (!config) {
    // Env vars not set: nothing can be saved, so say so loudly.
    console.error("[lead-form] PIPEDRIVE_* env vars are not set; lead not saved");
    return res.status(503).json({ ok: false, code: "not_configured" });
  }

  try {
    const organization = submission.company
      ? await findOrCreateOrganization(config, submission.company)
      : undefined;
    const person = await findOrCreatePerson(
      config,
      submission.person,
      organization && organization.id
    );

    // Missing custom fields must never block a lead; the note has it all.
    const values = fieldValues(submission);
    let customFields = {};
    let unsaved;
    try {
      ({ payload: customFields, unsaved } = buildCustomFields(
        await getFieldMap(config),
        values
      ));
    } catch (error) {
      console.warn(`[lead-form] custom fields skipped: ${error.message}`);
      ({ unsaved } = buildCustomFields({}, values));
    }

    const leadBody = {
      title: leadTitle(submission, organization && organization.name),
      person_id: person.id,
      ...(organization && { organization_id: organization.id }),
      origin_id: `projectory-web:${submission.form}`,
      ...(submission.context.utmCampaign && {
        channel_id: submission.context.utmCampaign,
      }),
    };
    let lead;
    try {
      lead = await pipedrive(config, "POST", "/v1/leads", {
        ...leadBody,
        ...customFields,
      });
    } catch (error) {
      // A custom field value Pipedrive won't accept must never cost the lead:
      // save it without the custom fields (the note still has everything).
      const rejected =
        error.message.includes("HTTP 400") && Object.keys(customFields).length;
      if (!rejected) throw error;
      console.warn(`[lead-form] custom fields rejected: ${error.message}`);
      lead = await pipedrive(config, "POST", "/v1/leads", leadBody);
      ({ unsaved } = buildCustomFields({}, values));
    }
    if (unsaved.length) {
      // Field names only, never the submitted values.
      console.warn(`[lead-form] fields not filled: ${unsaved.join(", ")}`);
    }
    await pipedrive(config, "POST", "/v1/notes", {
      content: noteHtml(submission, unsaved),
      lead_id: lead.data.id,
      pinned_to_lead_flag: 1,
    });

    return res.status(200).json({ ok: true });
  } catch (error) {
    // Endpoint and status only; never the submitted personal data.
    console.error(`[lead-form] ${submission.form} failed: ${error.message}`);
    return res.status(502).json({ ok: false, code: "pipedrive_error" });
  }
}

module.exports = handler;

// Used by scripts/setup-pipedrive.cjs, so the fields it creates always match
// the ones this function fills.
module.exports.FIELDS = FIELDS;
module.exports.getConfig = getConfig;
module.exports.pipedrive = pipedrive;
module.exports.listDealFields = listDealFields;
