import LandingHero from '@/components/LandingHero/LandingHero';
import FaqAccordion from '@/components/FaqAccordion/FaqAccordion';
import CtaBanner from '@/components/sections/CtaBanner/CtaBanner';
import { coralTeal, creamCoral, lime, redLime } from '@/assets/images/shapes/floaters';
import { caseStudiesFAQ } from '@/data/faq';
import { scrollToId } from '@/lib/scrollToId';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { pageMeta } from '@/config/seo';
import StatCards from './components/StatCards/StatCards';
import FeaturedStories from './components/FeaturedStories/FeaturedStories';
import Testimonials from './components/Testimonials/Testimonials';
import ClientWall from './components/ClientWall/ClientWall';
import { ctaBanner, featuredStories, stats, testimonials } from './caseStudiesPageData';
import styles from './CaseStudies.module.css';

const CaseStudies = () => {
  useDocumentMeta(pageMeta.caseStudies);

  return (
    <div className={styles.page}>
      <LandingHero
        className={styles.hero}
        pill="Case Studies"
        title={'Turning Ideas\nInto Impact'}
        description="Explore how our projects redefine interactive experiences and create lasting Impacts."
        buttonLabel="Explore Case Studies"
        onButtonClick={() => scrollToId(featuredStories.id)}
        shapes={{ upper: coralTeal, midLeft: creamCoral, midRight: lime, lower: redLime }}
        midRightRotateRange={[170, 105]}
        flipMidRight
        solidShapes
        entranceKey="case-studies"
      />

      {/* Only the new sections grow on wide screens; the hero and FAQ keep their own sizes. */}
      <div className={styles.scaled}>
        <div className={styles.sections}>
          <StatCards stats={stats} />
          <FeaturedStories {...featuredStories} />
          <Testimonials {...testimonials} />
          <ClientWall />
        </div>

        <CtaBanner variant="coral" {...ctaBanner} />
      </div>

      <div className={styles.faqAccordion}>
        <FaqAccordion
          className={styles.faqAccordionInner}
          title={'Questions? We\nhave answers.'}
          items={caseStudiesFAQ}
        />
      </div>
    </div>
  );
};

export default CaseStudies;
