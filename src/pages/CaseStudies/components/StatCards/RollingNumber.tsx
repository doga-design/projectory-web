import type { CSSProperties } from 'react';
import styles from './RollingNumber.module.css';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

type ReelStyle = CSSProperties & { '--digit': number; '--delay': string };

/**
 * A number whose digits each roll up from 0 to their place in one pass, landing left to right.
 * Visual only: give screen readers the number separately.
 */
const RollingNumber = ({
  value,
  rolled,
  delay = 0,
}: {
  value: number;
  /** Rolls once this turns true; before then every digit shows 0. */
  rolled: boolean;
  /** Seconds before the first digit moves. */
  delay?: number;
}) => (
  <span className={styles.number} aria-hidden>
    {[...String(value)].map((digit, index) => (
      <span key={index} className={styles.window}>
        <span
          className={styles.reel}
          style={
            {
              '--digit': rolled ? Number(digit) : 0,
              '--delay': `${delay + index * 0.06}s`,
            } as ReelStyle
          }
        >
          {DIGITS.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </span>
      </span>
    ))}
  </span>
);

export default RollingNumber;
