import { useRef } from 'react';
import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from 'framer-motion';
import FloatingShapes from '@/components/FloatingShapes/FloatingShapes';
import { apricot, limeOlive, teal, yellowCoral } from '@/assets/images/shapes/floaters';
import RollingNumber from './RollingNumber';
import styles from './StatCards.module.css';

interface Stat {
  label: string;
  value: number;
  suffix?: string;
}

const CARDS = 3;
/** How far behind the card on its left each card settles, as a share of the scroll. */
const STAGGER = 0.08;
/** Seconds between one card's number rolling and the next. */
const ROLL_STAGGER = 0.15;

const smoothstep = (p: number) => p * p * (3 - 2 * p);

/** One card's share of the section's progress, a little behind the card to its left. */
const useCardProgress = (progress: MotionValue<number>, index: number) =>
  useTransform(progress, (p) => {
    const span = 1 - STAGGER * (CARDS - 1);
    return smoothstep(Math.min(1, Math.max(0, (p - index * STAGGER) / span)));
  });

const StatCard = ({
  stat,
  index,
  progress,
  rolled,
}: {
  stat: Stat;
  index: number;
  progress: MotionValue<number>;
  rolled: boolean;
}) => {
  // Where the card rests and how far it travels are in the CSS; this only says how far along it is.
  const share = useCardProgress(progress, index);

  return (
    <motion.li className={styles.card} style={{ '--p': share } as MotionStyle}>
      <p className={styles.label}>{stat.label}</p>
      <p className={styles.value}>
        <span className={styles.srOnly}>
          {stat.value}
          {stat.suffix}
        </span>
        <RollingNumber value={stat.value} rolled={rolled} delay={index * ROLL_STAGGER} />
        <span aria-hidden>{stat.suffix}</span>
      </p>
    </motion.li>
  );
};

/** Three glass stat cards in a fan that settle gently into place as the section scrolls in, their
    numbers rolling up, with brand shapes closing in around them. */
const StatCards = ({ stats }: { stats: readonly Stat[] }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const inView = useInView(sectionRef, { once: true, amount: 0.5 });

  // Tied straight to the scroll, as the Get Started cards are: no spring to lag behind it.
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'center center'],
  });
  const atRest = useMotionValue(1);
  const progress = reducedMotion ? atRest : scrollYProgress;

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
            rolled={inView || !!reducedMotion}
          />
        ))}
      </ul>
    </section>
  );
};

export default StatCards;
