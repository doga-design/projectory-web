import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import DriftRow from '@/components/DriftRow/DriftRow';
import VideoLightbox from '@/components/VideoLightbox/VideoLightbox';
import { cloudinaryVideoPoster, optimizeCloudinaryUrl } from '@/utils/cloudinaryHelpers';
import SectionHeader from '../SectionHeader/SectionHeader';
import { QuoteCard, VideoCard } from './TestimonialCard';
import type { Testimonial, TestimonialQuote } from '../../caseStudiesPageData';
import styles from './Testimonials.module.css';

/** The names' colours, in turn down the cards. */
const ACCENTS = [
  'var(--brand-lime)',
  'var(--brand-yellow)',
  'var(--brand-pink)',
  'var(--brand-coral)',
  'var(--brand-teal)',
] as const;

/** How far below its place the wall starts, before gliding up as the section comes in. */
const ENTRANCE_OFFSET = 120;

type Card = Testimonial | TestimonialQuote;
const isQuote = (card: Card): card is TestimonialQuote => !('video' in card);

interface TestimonialsProps {
  eyebrow: string;
  title: string;
  featured: Testimonial & { quote: string; role: string };
  cards: readonly Card[];
}

/**
 * The featured testimonial, large, beside a wall of the rest. On wide screens the wall is its own
 * scroll area, fading at an edge while there's more past it and handing the scroll back to the
 * page at either end; it starts a little low and rises into place as the section comes in. The
 * wall is a screen tall, taller than the card, which stays put beside it as the page scrolls past.
 * Smaller screens get a drifting row instead.
 */
const Testimonials = ({ eyebrow, title, featured, cards }: TestimonialsProps) => {
  const sectionRef = useRef<HTMLElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [playing, setPlaying] = useState<Testimonial | null>(null);
  const [edges, setEdges] = useState({ above: false, below: false });

  // The wall rises into place as the box comes up the screen, so it's clear there's more below.
  const { scrollYProgress } = useScroll({ target: boxRef, offset: ['start end', 'start 0.2'] });
  const smoothed = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  const atRest = useMotionValue(1);
  const progress = reducedMotion ? atRest : smoothed;
  const y = useTransform(progress, (p) => (1 - p * p * (3 - 2 * p)) * ENTRANCE_OFFSET);

  // Which edges have more past them, so only those fade.
  useEffect(() => {
    const wall = wallRef.current;
    if (!wall) return;
    const update = () =>
      setEdges({
        above: wall.scrollTop > 1,
        below: wall.scrollTop + wall.clientHeight < wall.scrollHeight - 1,
      });
    update();
    wall.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(wall);
    return () => {
      wall.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, []);

  // The height of the header above the box, so the card can leave room for it: the section's first
  // view, header and card together, then fits the screen too.
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const box = boxRef.current;
    if (!section || !box) return;
    const measure = () => {
      const leadIn = box.getBoundingClientRect().top - section.getBoundingClientRect().top;
      section.style.setProperty('--lead-in', `${Math.round(leadIn)}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const renderCard = (card: Card, index: number) => {
    const accent = ACCENTS[index % ACCENTS.length];
    return isQuote(card) ? (
      <QuoteCard quote={card} accent={accent} />
    ) : (
      <VideoCard testimonial={card} accent={accent} onPlay={() => setPlaying(card)} />
    );
  };

  // Dealt into two columns in turn, which the cards' different heights then stagger.
  const columns = [0, 1].map((column) =>
    cards.flatMap((card, index) => (index % 2 === column ? [{ card, index }] : []))
  );
  const keyOf = (card: Card) => (isQuote(card) ? `quote-${card.name}` : card.video);

  return (
    <section ref={sectionRef} className={styles.section}>
      <SectionHeader eyebrow={eyebrow} title={title} accent="coral" />

      <div ref={boxRef} className={styles.box}>
        <div className={styles.featured}>
          <VideoCard
            testimonial={featured}
            accent="var(--brand-coral)"
            featured
            onPlay={() => setPlaying(featured)}
          />
        </div>

        <div
          ref={wallRef}
          className={styles.wall}
          data-more-above={edges.above || undefined}
          data-more-below={edges.below || undefined}
        >
          <motion.div className={styles.columns} style={{ y }}>
            {columns.map((column, i) => (
              <ul key={i} className={styles.column}>
                {column.map(({ card, index }) => (
                  <li key={keyOf(card)}>{renderCard(card, index)}</li>
                ))}
              </ul>
            ))}
          </motion.div>
        </div>
      </div>

      <div className={styles.row}>
        <DriftRow
          items={cards.map((card, index) => ({ card, index }))}
          getKey={({ card }) => keyOf(card)}
          renderItem={({ card, index }) => renderCard(card, index)}
          className={styles.drift}
        />
      </div>

      {playing && (
        <VideoLightbox
          src={optimizeCloudinaryUrl(playing.video, 'q_auto')}
          poster={cloudinaryVideoPoster(playing.video, playing.still, 1600)}
          label={`${playing.name}’s testimonial`}
          onClose={() => setPlaying(null)}
        />
      )}
    </section>
  );
};

export default Testimonials;
