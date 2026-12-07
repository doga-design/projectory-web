import { caseStudiesData } from '@/data/caseStudies';

/** The page's sections in order, each with its own copy. */

export const stats = [
  { label: 'Brands that came\nback for more', value: 32 },
  { label: 'Attendees actively\nparticipating', value: 94, suffix: '%' },
  { label: 'Events\nTransformed', value: 37 },
] as const;

export const featuredStories = {
  id: 'featured-stories',
  eyebrow: 'Featured Stories',
  title: 'One story for every\nkind of room',
  /** In order; each study's copy, image and logo come from caseStudiesData. */
  studyIds: [
    'cibc-global-leadership-summit',
    'pcma-2024-cema-summit',
    'surescripts-sales-kickoff',
    'deloitte-connect-2024',
  ],
} as const;

export interface Testimonial {
  name: string;
  role?: string;
  video: string;
  /** Second the card's still is taken from: a clear shot, past any fade-in or name caption. */
  still: number;
}

export interface TestimonialQuote {
  name: string;
  role: string;
  quote: string;
}

const VIDEO = 'https://res.cloudinary.com/dazzkestf/video/upload';

/** A quote from a case study's own testimonial section, by its author. */
const caseStudyQuote = (author: string): TestimonialQuote => {
  for (const study of caseStudiesData) {
    for (const section of study.sections) {
      if (section.type !== 'testimonialSizzle' || !section.content) continue;
      const content = section.content as { quote: string; author: string; role: string };
      if (content.author === author) {
        return {
          name: content.author,
          role: content.role.trim(),
          // The stored quotes carry their own straight quote marks; the cards set curly ones.
          quote: content.quote.replace(/^"|"$/g, ''),
        };
      }
    }
  }
  throw new Error(`No case study testimonial by ${author}`);
};

// The case study gives Sandra Sandy Sharman's title; her video's caption has her own.
const sandra = { ...caseStudyQuote('Sandra Rondzik'), role: 'VP of Client Strategy, CIBC' };
const traci = caseStudyQuote('Traci DePuy');
const dejan = caseStudyQuote('Dejan Slokar');

/** Names and roles as the videos' own captions give them. */
export const testimonials = {
  eyebrow: 'Testimonials',
  title: 'What Our\nClients Are Saying',
  featured: {
    name: 'Sandy Sharman',
    role: 'Group Head, People Culture & Brand, CIBC',
    quote:
      'Projectory helped bring our conference to life. As soon as I heard they took the analog experience and could make it read out results for us, I was blown away.',
    video: `${VIDEO}/v1796662951/008_-_Client_Spotlight_Sandy_shares_how_Projectory.live_brings_analog_data_to_life_n4e3ANoRvcg_neocjx.mp4`,
    still: 15,
  },
  /** The cards beside it, in order: videos, with a quote card every few. */
  cards: [
    {
      name: traci.name,
      role: traci.role,
      video: `${VIDEO}/v1796662951/002_-_Client_Spotlight_Traci_s_Experience_Leveraging_Projectory_for_Enhanced_Data_and_Engagement_at_CEMA_Hy97hQsx6Ms_tzige4.mp4`,
      still: 18,
    },
    {
      name: sandra.name,
      role: sandra.role,
      video: `${VIDEO}/q_auto/v1749518979/CIBC_2024_Testimonial_IP_Website_V2_xomytk_vjqsrz.mp4`,
      still: 7,
    },
    {
      name: dejan.name,
      role: dejan.role,
      video: `${VIDEO}/v1796662951/013_-_Testimonial_with_Dejan_ZqpnyrbIq3s_heil8z.mp4`,
      still: 15,
    },
    dejan,
    {
      name: 'Akil Bishop',
      role: 'SVP, Region Head Ontario West, Banking Centres',
      video: `${VIDEO}/v1796662953/003_-_Client_Spotlight_Akil_s_Wow_Moment_Unveiled_through_Future_s_Web_LI35w1no6z8_gpb0vg.mp4`,
      still: 15,
    },
    {
      name: 'Client Highlights',
      video: `${VIDEO}/v1796662952/001_-_Testimonials_Sizzle_PCTFEtSYBlo_kfeyhf.mp4`,
      still: 1,
    },
    {
      name: 'Audrey Kerr',
      role: 'Event Marketing Partners',
      video: `${VIDEO}/v1796662948/005_-_Client_Spotlight_Audrey_s_Experience_Short_Delivery_Mechanism_with_Reflection_Collection_at_CEMA_x7A20lGa80M_gu78rw.mp4`,
      still: 5,
    },
    {
      name: 'Romal Bryce',
      role: 'Market Vice President, CIBC Commercial and Business Banking',
      video: `${VIDEO}/v1796662950/004_-_Client_Spotlight_How_Romal_Discovered_New_Ways_to_Innovate_u-a7mJY4hgg_abfebr.mp4`,
      still: 11,
    },
    sandra,
    {
      name: 'Tim Matthews',
      role: 'COO, Lifemark',
      video: `${VIDEO}/v1796662949/015_-_Tim_s_Testimonial_at_Lifemark_AGlIxHh9jKE_yrsndn.mp4`,
      still: 15,
    },
    {
      name: 'Raha Torabi & Manish Daftari',
      role: 'Partners, Vialto',
      video: `${VIDEO}/v1796662949/010_-_Client_Spotlight_Raha_Manish_testimonial_ND7AygN9ytA_qb7tlu.mp4`,
      still: 14,
    },
    {
      name: 'Stewart Beak & Valentina Cestra',
      role: 'Amazon Web Services and Bailey Metal Products, at Deloitte Connect',
      video: `${VIDEO}/v1796662952/007_-_Shared_Perspectives_Gamification_Instant_Visuals_Hear_What_Event_Participants_Are_Saying_c9gqoJ4R7s8_h0soiv.mp4`,
      still: 7,
    },
    {
      name: 'Rachel Taylor',
      role: 'Senior Specialist, Rockwell Automation',
      video: `${VIDEO}/v1796662948/016_-_Rachel_s_Testimonial_at_Vialto_about_Venting_Machine_lhxMDhZZ_4o_setvef.mp4`,
      still: 8,
    },
    traci,
    {
      name: 'Sonya Lockyer',
      role: 'CEO, Lifemark',
      video: `${VIDEO}/v1796662950/011_-_Projectory_Lifemark_2026_-_Client_Testimonial_s6VorgwRFog_axsqok.mp4`,
      still: 8,
    },
    {
      name: 'Trace Morgan',
      role: 'Event Marketing Leader',
      video: `${VIDEO}/v1796662952/012_-_Testimonial_with_Trace__yAPD2xF6E8_jvgbly.mp4`,
      still: 26,
    },
  ] satisfies (Testimonial | TestimonialQuote)[],
};

export const ctaBanner = {
  title: 'Your next event is the story',
  body: 'Tell us about your audience and goals. We’ll show you what we’d build, and what it did for teams like yours.',
  primary: { label: 'Book a Meeting', to: '/get-started#contact-form' },
  secondary: { label: 'Contact Us', to: '/get-started#contact-form' },
} as const;
