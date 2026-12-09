// Client wall (Case Studies page): PLACEHOLDER data laid out like the logo-wall mockup.
// The pairings of client, event type and industry, and the locations and attendance
// figures, are made up; only the logos and the testimonial videos are real.
import cibc from '@/assets/images/logos/cibc.webp';
import cema from '@/assets/images/logos/cema.webp';
import deloitte from '@/assets/images/logos/deloitte.webp';

export const eventTypes = [
  'Sales Kickoff',
  'Leadership Summit',
  'User/Customer Conference',
  'Industry Event',
] as const;

export const industries = [
  'Finance',
  'Healthcare',
  'Tech',
  'Construction',
  'Retail',
  'Professional Services',
  'Energy',
  'Media',
  'Logistics',
  'Events',
] as const;

export type EventType = (typeof eventTypes)[number];
export type Industry = (typeof industries)[number];

type Client = {
  name: string;
  logo: string;
  industry: Industry;
  location: string;
  /** A testimonial video, when there is one (the client's case-study video). */
  video?: string;
};

const VIDEO = 'https://res.cloudinary.com/dazzkestf/video/upload/q_auto';

const clients = {
  cibc: {
    name: 'CIBC',
    logo: cibc,
    industry: 'Finance',
    location: 'Toronto, ON',
    video: `${VIDEO}/v1749518979/CIBC_2024_Testimonial_IP_Website_V2_xomytk_vjqsrz.mp4`,
  },
  // Same white logo the Surescripts case study uses; not in the repo yet.
  surescripts: {
    name: 'Surescripts',
    logo: 'https://surescripts.com/themes/surescripts/templates/landing-pages/assets/images/logo--white.svg',
    industry: 'Healthcare',
    location: 'Scottsdale, AZ',
  },
  cema: {
    name: 'CEMA',
    logo: cema,
    industry: 'Events',
    location: 'Chicago, IL',
    video: `${VIDEO}/v1749519222/CEMA_Multiple_Client_Testimonial_IP_Website_WITH_AUDIO_V4_aqvrpm_f37cn7.mp4`,
  },
  deloitte: {
    name: 'Deloitte',
    logo: deloitte,
    industry: 'Professional Services',
    location: 'Toronto, ON',
    video: `${VIDEO}/v1749520819/Deloitte_2024_Client_Testimonials_c7n2c3_u7ol2s.mp4`,
  },
} satisfies Record<string, Client>;

type ClientId = keyof typeof clients;

const SK = 'Sales Kickoff';
const LS = 'Leadership Summit';
const UC = 'User/Customer Conference';
const IE = 'Industry Event';

// In the mockup's order.
const rows: [ClientId, EventType][] = [
  ['cibc', SK],
  ['surescripts', LS],
  ['cema', IE],
  ['deloitte', IE],
  ['deloitte', UC],
  ['cema', LS],
  ['cibc', SK],
  ['surescripts', LS],
  ['cema', IE],
  ['surescripts', LS],
  ['deloitte', SK],
  ['cibc', LS],
  ['surescripts', SK],
  ['cibc', LS],
  ['cema', IE],
  ['deloitte', IE],
  ['cema', SK],
  ['deloitte', UC],
  ['surescripts', LS],
  ['cibc', LS],
  ['surescripts', SK],
  ['cibc', IE],
  ['cema', SK],
  ['deloitte', UC],
  ['cibc', IE],
  ['deloitte', LS],
  ['surescripts', IE],
  ['cema', LS],
  ['cema', IE],
  ['surescripts', UC],
  ['cibc', IE],
  ['deloitte', LS],
];

const ATTENDANCE = [500, 250, 1200, 800, 350, 2000, 150, 600];

export type WallEvent = Client & { id: string; eventType: EventType; attendance: number };

export const wallEvents: WallEvent[] = rows.map(([clientId, eventType], i) => ({
  id: `${clientId}-${i}`,
  ...clients[clientId],
  eventType,
  attendance: ATTENDANCE[i % ATTENDANCE.length],
}));
