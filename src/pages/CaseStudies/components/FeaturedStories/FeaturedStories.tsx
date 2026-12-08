import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInView } from 'framer-motion';
import useEmblaCarousel from 'embla-carousel-react';
import { caseStudiesData } from '@/data/caseStudies';
import Button from '@/components/Button/Button';
import CloudinaryImage from '@/components/CloudinaryImage/CloudinaryImage';
import SectionHeader from '../SectionHeader/SectionHeader';
import ProgressDots from './ProgressDots';
import { useStageHeight } from './useStageHeight';
import styles from './FeaturedStories.module.css';

/** How long each story stays up before the next one slides in. The active dot's fill keeps the
    time, so the two can never drift apart. */
const CYCLE_MS = 6000;

interface FeaturedStoriesProps {
  id: string;
  eyebrow: string;
  title: string;
  studyIds: readonly string[];
}

/** The last two words joined by a no-break space, so a line never ends a block with one word. */
const noWidow = (text: string) => text.trim().replace(/\s+(\S+)$/, '\u00A0$1');

/** Where a slide sits from the one in the middle: -1 left, 1 right, 0 itself. Wraps, as the
    carousel loops. */
const placeOf = (index: number, selected: number, count: number) => {
  const offset = (index - selected + count) % count;
  return offset > count / 2 ? offset - count : offset;
};

/** A looping carousel of case studies, one in the middle with its neighbours peeking in at the
    sides, that moves on by itself. The middle one's copy sits below it. On phones, where the
    neighbours are slivers too thin to tap, arrows over the middle one step either way. */
const FeaturedStories = ({ id, eyebrow, title, studyIds }: FeaturedStoriesProps) => {
  const navigate = useNavigate();
  const sectionRef = useRef<HTMLElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLUListElement>(null);
  const inView = useInView(sectionRef, { amount: 0.3 });
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, align: 'center' });
  const [selected, setSelected] = useState(0);
  // Mouse only, so a tap on touch can't leave the cycle stuck paused.
  const [hovered, setHovered] = useState(false);
  // A keyboard user on Learn More, an arrow or a dot. A tap that focuses an arrow doesn't count.
  const [focused, setFocused] = useState(false);
  const paused = !inView || hovered || focused;

  const studies = studyIds.flatMap((studyId) => {
    const study = caseStudiesData.find((s) => s.id === studyId);
    return study ? [{ ...study, href: `/case-study/${study.id}` }] : [];
  });
  const count = studies.length;

  // The slides give up height on shorter screens, so slides, copy and dots fit below the navbar
  // together. The header above isn't counted: it scrolls by first.
  useStageHeight(carouselRef, stageRef);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setSelected(emblaApi.selectedScrollSnap());
    emblaApi.on('select', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi]);

  if (count === 0) return null;

  // The middle slide opens its study; a side one comes to the middle. Embla swallows the click
  // that ends a drag, so a swipe never counts.
  const onSlideClick = (index: number) => {
    if (index === selected) navigate(studies[index].href);
    else emblaApi?.scrollTo(index);
  };

  return (
    <section
      ref={sectionRef}
      id={id}
      className={styles.section}
      onFocus={(e) => e.target.matches(':focus-visible') && setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <SectionHeader eyebrow={eyebrow} title={title} accent="lime" />

      <div
        ref={carouselRef}
        className={styles.carousel}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setHovered(false)}
      >
        <div className={styles.stage}>
          <div className={styles.viewport} ref={emblaRef}>
            <ul ref={stageRef} className={styles.track}>
              {studies.map((study, index) => (
                // Embla measures the slide itself, so the shrinking happens on the card inside it.
                <li
                  key={study.id}
                  className={styles.slide}
                  data-place={placeOf(index, selected, count)}
                  onClick={() => onSlideClick(index)}
                >
                  <div className={styles.card}>
                    <CloudinaryImage
                      className={styles.image}
                      src={study.cardImage}
                      alt={study.name.trim()}
                      draggable={false}
                    />
                    <img className={styles.logo} src={study.clientLogo} alt="" draggable={false} />
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            className={`${styles.arrow} ${styles.arrowPrev}`}
            aria-label="Previous story"
            onClick={() => emblaApi?.scrollPrev()}
          >
            <span className={styles.chevron} aria-hidden />
          </button>
          <button
            type="button"
            className={`${styles.arrow} ${styles.arrowNext}`}
            aria-label="Next story"
            onClick={() => emblaApi?.scrollNext()}
          >
            <span className={styles.chevron} aria-hidden />
          </button>
        </div>

        {/* Every study's copy sits in the same cell, so the block is always as tall as the
            longest and never resizes between stories. The dots go under it, in its grid. */}
        <div className={styles.slides}>
          {studies.map((study, index) => {
            const isActive = index === selected;
            return (
              <div
                key={study.id}
                className={`${styles.copy}${isActive ? ` ${styles.copyActive}` : ''}`}
                inert={!isActive}
              >
                <div className={styles.heading}>
                  <h3 className={styles.headline}>{study.tagline}</h3>
                  <p className={styles.name}>{noWidow(study.name)}</p>
                </div>
                <div className={styles.details}>
                  <p className={styles.summary}>{noWidow(study.summary)}</p>
                  <Button variant="light" size="small" to={study.href}>
                    Learn More
                  </Button>
                </div>
              </div>
            );
          })}

          <ProgressDots
            labels={studies.map((study) => study.name.trim())}
            active={selected}
            duration={CYCLE_MS}
            paused={paused}
            onSelect={(index) => emblaApi?.scrollTo(index)}
            onComplete={() => emblaApi?.scrollNext()}
          />
        </div>
      </div>
    </section>
  );
};

export default FeaturedStories;
