import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useReducedMotion } from 'framer-motion';
import { cloudinaryVideoPoster, cloudinaryVideoPreview } from '@/utils/cloudinaryHelpers';
import type { Testimonial, TestimonialQuote } from '../../caseStudiesPageData';
import styles from './TestimonialCard.module.css';

type CardStyle = CSSProperties & { '--accent'?: string };

/** A testimonial video's card: its still, which plays on from there, silently, and who's speaking.
    The featured card plays on its own; the others while hovered. The whole card opens the video
    from the start, with its sound. */
export const VideoCard = ({
  testimonial,
  accent,
  featured,
  paused,
  onPlay,
}: {
  testimonial: Testimonial & { quote?: string };
  accent: string;
  /** The large card: a tag, the quote over the video, and a preview that plays by itself. */
  featured?: boolean;
  /** The full video is open: the featured card's preview holds still under it. */
  paused?: boolean;
  onPlay: () => void;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const reducedMotion = useReducedMotion();
  const autoPlays = featured && !reducedMotion;
  const [hovered, setHovered] = useState(false);
  // A small card's video is only fetched once the card is first hovered.
  const [loaded, setLoaded] = useState(!!featured);
  const poster = cloudinaryVideoPoster(testimonial.video, testimonial.still, featured ? 1200 : 700);

  // A small card plays while hovered. Runs again once the first hover has mounted the video.
  useEffect(() => {
    const video = videoRef.current;
    if (featured || !video || !hovered) return;
    video.play().catch(() => {});
    return () => video.pause();
  }, [featured, hovered, loaded]);

  // The featured card plays on its own, except under the full video.
  useEffect(() => {
    const video = videoRef.current;
    if (!autoPlays || !video) return;
    if (paused) video.pause();
    else video.play().catch(() => {});
  }, [autoPlays, paused]);

  return (
    <button
      type="button"
      className={`${styles.card} ${styles.video}${featured ? ` ${styles.featured}` : ''}`}
      style={{ '--accent': accent } as CardStyle}
      aria-label={`Play ${testimonial.name}’s testimonial`}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse') return;
        setLoaded(true);
        setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onClick={() => {
        // The full video takes over; the preview mustn't play on under it.
        setHovered(false);
        onPlay();
      }}
    >
      <span className={styles.mediaFrame} aria-hidden>
        <img className={styles.media} src={poster} alt="" loading="lazy" decoding="async" />
        {loaded && (
          <video
            ref={videoRef}
            className={`${styles.media} ${styles.preview}`}
            src={cloudinaryVideoPreview(testimonial.video, testimonial.still)}
            poster={poster}
            autoPlay={autoPlays}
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
