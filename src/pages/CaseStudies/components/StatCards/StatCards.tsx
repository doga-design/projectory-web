import { useEffect, useRef } from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from 'framer-motion';
import FloatingShapes from '@/components/FloatingShapes/FloatingShapes';
import { apricot, limeOlive, teal, yellowCoral } from '@/assets/images/shapes/floaters';
import styles from './StatCards.module.css';

interface Stat {
  label: string;
  value: number;
  suffix?: string;
}

const CARDS = 3;
/** How far behind the card on its left each card starts, as a share of the scroll. */
const STAGGER = 0.14;

const COUNT_SECONDS = 1.8;
const COUNT_STAGGER_SECONDS = 0.15;
/** A long ease-out: the count runs fast, then settles on the number. */
const COUNT_EASE = [0.16, 1, 0.3, 1] as const;

const smoothstep = (p: number) => p * p * (3 - 2 * p);

/** One card's share of the section's progress: it starts and finishes later than the card to its
    left, so the fan opens left to right. */
const useCardProgress = (progress: MotionValue<number>, index: number) =>
  useTransform(progress, (p) => {
    const span = 1 - STAGGER * (CARDS - 1);
    return smoothstep(Math.min(1, Math.max(0, (p - index * STAGGER) / span)));
  });

const StatCard = ({
  stat,
  index,
  progress,
  counting,
}: {
  stat: Stat;
  index: number;
  progress: MotionValue<number>;
  counting: boolean;
}) => {
  const reducedMotion = useReducedMotion();
  // The card's place in the fan is in the CSS, per screen size; this only says how far along it is.
  const share = useCardProgress(progress, index);

  const count = useMotionValue(reducedMotion ? stat.value : 0);
  const shown = useTransform(count, (v) => Math.round(v));

  useEffect(() => {
    if (!counting) return;
    if (reducedMotion) {
      count.set(stat.value);
      return;
    }
    const controls = animate(count, stat.value, {
      duration: COUNT_SECONDS,
      ease: COUNT_EASE,
      delay: index * COUNT_STAGGER_SECONDS,
    });
    return () => controls.stop();
  }, [counting, reducedMotion, count, stat.value, index]);

  return (
    <motion.li className={styles.card} style={{ '--p': share } as MotionStyle}>
      <p className={styles.label}>{stat.label}</p>
      <p className={styles.value}>
        {/* The final number for screen readers; the count is only for the eye. */}
        <span className={styles.srOnly}>
          {stat.value}
          {stat.suffix}
        </span>
        <span aria-hidden>
          <motion.span>{shown}</motion.span>
          {stat.suffix}
        </span>
      </p>
    </motion.li>
  );
};

/** Three glass stat cards that fan out left to right as the section scrolls in, their numbers
    counting up, with brand shapes closing in around them. */
const StatCards = ({ stats }: { stats: readonly Stat[] }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const counting = useInView(sectionRef, { once: true, amount: 0.5 });

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'center center'],
  });
  // The same spring the shapes arrive on, so cards and shapes settle together.
  const smoothed = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  const atRest = useMotionValue(1);
  const progress = reducedMotion ? atRest : smoothed;

  return (
    <section ref={sectionRef} className={styles.section}>
      <FloatingShapes
        motionType="arrive"
        solidShapes
        shapes={{ upper: yellowCoral, midLeft: teal, midRight: limeOlive, lower: apricot }}
      />
      <ul className={styles.cards}>
        {stats.map((stat, index) => (
          <StatCard
            key={stat.label}
            stat={stat}
            index={index}
            progress={progress}
            counting={counting}
          />
        ))}
      </ul>
    </section>
  );
};

export default StatCards;
