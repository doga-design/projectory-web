import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cloudinaryVideoFrom, cloudinaryVideoPoster } from '@/utils/cloudinaryHelpers';
import type { Testimonial, TestimonialQuote } from '../../caseStudiesPageData';
import styles from './TestimonialCard.module.css';

type CardStyle = CSSProperties & { '--accent'?: string };

/** A testimonial video's card: its still, which plays on from there, with sound, while hovered,
    and who's speaking. The whole card opens the video from the start. */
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
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hovered, setHovered] = useState(false);
  // The video is only fetched once the card is first hovered.
  const [loaded, setLoaded] = useState(false);
  const poster = cloudinaryVideoPoster(testimonial.video, testimonial.still, featured ? 1200 : 700);

  // Plays while hovered, with sound if the browser allows it (once the visitor has clicked or
  // tapped anywhere on the page), else silently. Runs again once the first hover has mounted it.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !hovered) return;
    let stillHovered = true;
    video.muted = false;
    video.play().catch((error: DOMException) => {
      // Only a refusal of sound; a play cut short by leaving the card stays stopped.
      if (!stillHovered || error.name !== 'NotAllowedError') return;
      video.muted = true;
      video.play().catch(() => {});
    });
    return () => {
      stillHovered = false;
      video.pause();
    };
  }, [hovered, loaded]);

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
            src={cloudinaryVideoFrom(testimonial.video, testimonial.still)}
            poster={poster}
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
