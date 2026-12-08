import { useState } from 'react';
import DriftRow from '@/components/DriftRow/DriftRow';
import VideoLightbox from '@/components/VideoLightbox/VideoLightbox';
import { cloudinaryVideoPoster, optimizeCloudinaryUrl } from '@/utils/cloudinaryHelpers';
import SectionHeader from '../SectionHeader/SectionHeader';
import DriftColumns from './DriftColumns';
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

type Card = Testimonial | TestimonialQuote;
const isQuote = (card: Card): card is TestimonialQuote => !('video' in card);

interface TestimonialsProps {
  eyebrow: string;
  title: string;
  featured: Testimonial & { quote: string; role: string };
  cards: readonly Card[];
}

/**
 * The featured testimonial, large, beside a wall of the rest that drifts upwards without end and
 * scrolls, endlessly, under the wheel. The wall runs past the screen, two to three times the card's height,
 * and the card stays put beside it as the page scrolls past.
 * Smaller screens get a drifting row instead.
 */
const Testimonials = ({ eyebrow, title, featured, cards }: TestimonialsProps) => {
  const [playing, setPlaying] = useState<Testimonial | null>(null);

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
    <section className={styles.section}>
      <SectionHeader eyebrow={eyebrow} title={title} accent="coral" />

      <div className={styles.box}>
        <div className={styles.featured}>
          <VideoCard
            testimonial={featured}
            accent="var(--brand-coral)"
            featured
            paused={playing !== null}
            onPlay={() => setPlaying(featured)}
          />
        </div>

        <DriftColumns
          columns={columns}
          getKey={({ card }) => keyOf(card)}
          renderItem={({ card, index }) => renderCard(card, index)}
          className={styles.wall}
        />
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
