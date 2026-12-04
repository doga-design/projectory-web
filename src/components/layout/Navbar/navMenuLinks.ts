// Links shared by the desktop dropdowns (NavMenus.tsx) and the mobile menu (Navbar.tsx).
import { caseStudyEventTypes } from '@/data/caseStudies';
import { productTags } from '@/pages/Products/productsData';

export const objectives = productTags.filter((tag) => tag.value !== 'All Products');
export const objectiveHref = (value: string) =>
  `/products?tag=${encodeURIComponent(value)}#tagContent`;

/** The dropdowns' links, for the mobile menu's expandable sections (no cards on mobile). */
export const MOBILE_SUBMENUS: Record<'products' | 'caseStudies', { to: string; label: string }[]> =
  {
    products: objectives.map((tag) => ({ to: objectiveHref(tag.value), label: tag.label })),
    caseStudies: caseStudyEventTypes.map(({ label, id }) => ({ to: `/case-study/${id}`, label })),
  };
