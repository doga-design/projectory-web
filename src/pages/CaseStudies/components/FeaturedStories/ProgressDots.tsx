import type { CSSProperties } from 'react';
import styles from './ProgressDots.module.css';

interface ProgressDotsProps {
  /** What each dot leads to, for screen readers. */
  labels: readonly string[];
  active: number;
  /** How long the active dot takes to fill: the time until the next one. */
  duration: number;
  /** Holds the fill where it is, while the carousel waits. */
  paused: boolean;
  onSelect: (index: number) => void;
  /** The active dot has filled: time to move on. Never called under reduced motion, which shows
      the bar full and leaves the carousel still until asked. */
  onComplete: () => void;
}

/** One dot per slide. The active one stretches into a bar that fills until the carousel moves on. */
const ProgressDots = ({
  labels,
  active,
  duration,
  paused,
  onSelect,
  onComplete,
}: ProgressDotsProps) => (
  <div
    className={`${styles.dots}${paused ? ` ${styles.paused}` : ''}`}
    style={{ '--duration': `${duration}ms` } as CSSProperties}
  >
    {labels.map((label, index) => {
      const isActive = index === active;
      return (
        <button
          key={label}
          type="button"
          className={`${styles.dot}${isActive ? ` ${styles.active}` : ''}`}
          aria-label={label}
          aria-current={isActive || undefined}
          onClick={() => onSelect(index)}
        >
          {/* Keyed on the active slide, so the fill starts again from empty each time, whether
              the carousel moved on itself or was moved. */}
          {isActive && labels.length > 1 && (
            <span key={active} className={styles.fill} onAnimationEnd={onComplete} />
          )}
        </button>
      );
    })}
  </div>
);

export default ProgressDots;
