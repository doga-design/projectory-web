import { useState, type CSSProperties } from 'react';
import { cloudinaryVideoPoster, cloudinaryVideoPreview } from '@/utils/cloudinaryHelpers';
import type { Testimonial, TestimonialQuote } from '../../caseStudiesPageData';
import styles from './TestimonialCard.module.css';

type CardStyle = CSSProperties & { '--accent'?: string };

/** A testimonial video's card: its still, which plays a short silent preview from there while hovered, and
    who's speaking. The whole card opens the video, with sound. */
export const VideoCard = ({
  testimonial,
  accent,
  featured,
  onPlay,
}: {
  testimonial: Testimonial & { quote?: string };
  accent: string;
  /** The large card: a tag, and the quote over the video. */
  featured?: boolean;
  onPlay: () => void;
}) => {
  // The preview is only fetched once the card is first hovered.
  const [loadPreview, setLoadPreview] = useState(false);
  const poster = cloudinaryVideoPoster(testimonial.video, testimonial.still, featured ? 1200 : 700);

  return (
    <button
      type="button"
      className={`${styles.card} ${styles.video}${featured ? ` ${styles.featured}` : ''}`}
      style={{ '--accent': accent } as CardStyle}
      aria-label={`Play ${testimonial.name}’s testimonial`}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setLoadPreview(true)}
      onClick={onPlay}
    >
      <span className={styles.mediaFrame} aria-hidden>
        <img className={styles.media} src={poster} alt="" loading="lazy" decoding="async" />
        {loadPreview && (
          <video
            className={`${styles.media} ${styles.preview}`}
            src={cloudinaryVideoPreview(testimonial.video, testimonial.still)}
            poster={poster}
            preload="none"
            autoPlay
            muted
            loop
            playsInline
          />
        )}
      </span>

      {featured && <span className={styles.tag}>Featured Story</span>}

      <span className={styles.content}>
        {testimonial.quote && <span className={styles.quote}>“{testimonial.quote}”</span>}
        <span className={styles.caption}>
          <span className={styles.name}>{testimonial.name}</span>
          {testimonial.role && <span className={styles.role}>{testimonial.role}</span>}
        </span>
      </span>
    </button>
  );
};

/** A testimonial in words alone. */
export const QuoteCard = ({ quote, accent }: { quote: TestimonialQuote; accent: string }) => (
  <figure
    className={`${styles.card} ${styles.quoteCard}`}
    style={{ '--accent': accent } as CardStyle}
  >
    <blockquote className={styles.quote}>“{quote.quote}”</blockquote>
    <figcaption className={styles.caption}>
      <span className={styles.name}>{quote.name}</span>
      <span className={styles.role}>{quote.role}</span>
    </figcaption>
  </figure>
);
