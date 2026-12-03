// Sends a website lead to /api/lead-form, which creates it in Pipedrive (see api/lead-form.cjs).
//
// There is no client-side backup: any key the browser holds is public, so anyone could use the
// old Web3Forms one to skip the spam checks. If the lead can't be saved, the form says so and the
// visitor can retry or email us; the server logs the failure.

import { CONTACT_EMAIL } from '@/config/site';
import { getLeadContext } from '@/lib/visitorContext';

type LeadForm = 'contact' | 'estimate' | 'intro-deck' | 'partner-application';

export type LeadResult = { ok: true } | { ok: false; fieldErrors?: Record<string, string> };

export type LeadRequest = {
  form: LeadForm;
  fields: Record<string, unknown>;
  /** True for forms that live inside another page (footer, partner overlay). */
  embedded?: boolean;
};

/** How long the form was open (measured in the browser) and the hidden honeypot's value. */
type SpamSignals = { elapsedMs: number; honeypot: string };

export async function submitLead(
  { form, fields, embedded = false }: LeadRequest,
  { elapsedMs, honeypot }: SpamSignals
): Promise<LeadResult> {
  try {
    const response = await fetch('/api/lead-form', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        form,
        fields,
        context: getLeadContext({ embedded }),
        elapsedMs,
        honeypot,
      }),
    });
    const body = await response.json().catch(() => ({}));
    // Only an explicit { ok: true } counts as delivered.
    if (response.ok && body.ok === true) return { ok: true };
    if (response.status === 400) return { ok: false, fieldErrors: body.fieldErrors };
  } catch {
    // Network error: the form shows its error message.
  }
  return { ok: false };
}

/**
 * The form's status line for a failed send: the server's first validation message, or, when the
 * lead couldn't be saved at all, a retry prompt with our email address.
 */
export function leadErrorMessage(result: LeadResult): string {
  const fieldError = !result.ok && result.fieldErrors && Object.values(result.fieldErrors)[0];
  return fieldError || `Something went wrong. Please try again, or email us at ${CONTACT_EMAIL}.`;
}
