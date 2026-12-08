import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import styles from './DriftColumns.module.css';

/** Drift speed, in px per second, upwards. */
const DRIFT_SPEED = 24;
/** How gently the wall eases to a stop and back up to speed. Seconds. */
const EASE_SECONDS = 0.5;
/** How quickly a keyboard-focused card is brought into place. Seconds. */
const FOCUS_SECONDS = 0.12;
/** Where a keyboard-focused card is brought to, from the top of the wall. */
const FOCUS_INSET = 40;

/** Share of the way to a target to cover this frame, whatever the frame rate. */
const easeStep = (dt: number, seconds: number) => 1 - Math.exp(-dt / seconds);
/** Remainder that's never negative, so the columns wrap whichever way they move. */
const wrap = (value: number, size: number) => ((value % size) + size) % size;

interface DriftColumnsProps<T> {
  columns: readonly (readonly T[])[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  className?: string;
}

/** One column: its set (repeated to fill the wall once the drift has started), lifted by the shared
    position and wrapped by its own height, so columns of different heights each loop without a
    seam. */
const Column = <T,>({
  items,
  position,
  wallHeight,
  repeat,
  getKey,
  renderItem,
  onMeasure,
  onHover,
  onFocusCard,
}: {
  items: readonly T[];
  position: MotionValue<number>;
  wallHeight: number;
  /** Whether the repeats are drawn. Until then only the one set shows, so nothing reads twice. */
  repeat: boolean;
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  /** The height of one set: the wall is as tall as its tallest column's. */
  onMeasure: (height: number) => void;
  onHover: (hovering: boolean) => void;
  /** A card was focused from the keyboard: the position that brings it into view. */
  onFocusCard: (target: number) => void;
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const firstSetRef = useRef<HTMLUListElement>(null);
  const [setHeight, setSetHeight] = useState(0);
  const y = useTransform(() => (setHeight ? -wrap(position.get(), setHeight) : 0));

  // One set and the gap after it is the distance the column can wrap by without a visible jump.
  useEffect(() => {
    const track = trackRef.current;
    const firstSet = firstSetRef.current;
    if (!track || !firstSet) return;
    const measure = () => {
      setSetHeight(firstSet.offsetHeight + parseFloat(getComputedStyle(track).rowGap || '0'));
      onMeasure(firstSet.offsetHeight);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(firstSet);
    return () => observer.disconnect();
  }, [onMeasure]);

  // Enough to still fill the wall when the column is a whole set along.
  const copies = repeat && setHeight ? Math.ceil(wallHeight / setHeight) + 1 : 1;

  // The repeats are hidden from screen readers, so their buttons leave the tab order. Not `inert`:
  // that would also stop them responding to the mouse.
  useEffect(() => {
    trackRef.current
      ?.querySelectorAll('[aria-hidden="true"] a, [aria-hidden="true"] button')
      .forEach((el) => el.setAttribute('tabindex', '-1'));
  }, [copies, items]);

  return (
    <motion.div
      ref={trackRef}
      className={styles.track}
      style={{ y }}
      onFocus={(e) => {
        // Keyboard only: a mouse click on a card already in view shouldn't move it.
        const card = e.target.closest('li');
        if (!card || !setHeight || !e.target.matches(':focus-visible')) return;
        // Focus is only ever in the first set. Bring the card just below the top of the wall by
        // the shortest way that ends with this set, not a repeat, showing it.
        const set = card.parentElement;
        if (!set) return;
        const top = card.getBoundingClientRect().top - set.getBoundingClientRect().top;
        let move = top - Math.min(FOCUS_INSET, top) - wrap(position.get(), setHeight);
        if (move > setHeight / 2) move -= setHeight;
        if (move < -setHeight / 2) move += setHeight;
        onFocusCard(position.get() + move);
      }}
    >
      {Array.from({ length: copies }, (_, copy) => (
        <ul
          key={copy}
          ref={copy === 0 ? firstSetRef : undefined}
          className={styles.set}
          aria-hidden={copy > 0 || undefined}
        >
          {items.map((item) => (
            <li
              key={getKey(item)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && onHover(true)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && onHover(false)}
            >
              {renderItem(item)}
            </li>
          ))}
        </ul>
      ))}
    </motion.div>
  );
};

/**
 * Side-by-side columns of cards that drift slowly upwards forever, easing to a stop while a card
 * is hovered or focused. The wall is exactly as tall as its tallest column, so scrolling the page
 * past it shows every card once; it holds still until its bottom is on screen, and only then starts
 * to drift and loop. The wheel always scrolls the page: the wall is endless and taller than
 * the screen, so taking the wheel over it left people stuck in the section. Only the first copy of each column is exposed to keyboards and screen readers.
 */
const DriftColumns = <T,>({ columns, getKey, renderItem, className }: DriftColumnsProps<T>) => {
  const wallRef = useRef<HTMLDivElement>(null);
  const [wallHeight, setWallHeight] = useState(0);
  const [setHeights, setSetHeights] = useState<number[]>([]);
  const [drifting, setDrifting] = useState(false);
  const position = useMotionValue(0);
  const inView = useInView(wallRef);
  const reducedMotion = useReducedMotion();

  // Per-frame state, kept out of React so the wall never re-renders as it moves.
  const motionState = useRef({
    position: 0,
    velocity: 0,
    hovering: false,
    focusTarget: null as number | null,
  });

  const columnCount = columns.length;
  // One stable callback per column, so measuring doesn't re-run its effect.
  const measureCallbacks = useMemo(
    () =>
      Array.from(
        { length: columnCount },
        (_, index) => (height: number) =>
          setSetHeights((heights) => {
            if (heights[index] === height) return heights;
            const next = [...heights];
            next[index] = height;
            return next;
          })
      ),
    [columnCount]
  );
  const contentHeight = setHeights.length ? Math.max(...setHeights.filter(Boolean), 0) : 0;

  useEffect(() => {
    const wall = wallRef.current;
    if (!wall) return;
    const observer = new ResizeObserver(() => setWallHeight(wall.clientHeight));
    observer.observe(wall);
    return () => observer.disconnect();
  }, []);

  useAnimationFrame((_, delta) => {
    if (!inView) return;
    const wall = wallRef.current;
    if (!drifting) {
      // Every card has been on screen once the wall's bottom has: from then on it may loop.
      if (wall && contentHeight && wall.getBoundingClientRect().bottom <= window.innerHeight) {
        // A card focused while the wall was still is already in view: nothing to bring in.
        motionState.current.focusTarget = null;
        setDrifting(true);
      }
      return;
    }
    const state = motionState.current;
    // A long frame (a background tab coming back) shouldn't throw the wall forward.
    const dt = Math.min(delta, 50) / 1000;

    const target = reducedMotion || state.hovering || state.focusTarget !== null ? 0 : DRIFT_SPEED;
    state.velocity += (target - state.velocity) * easeStep(dt, EASE_SECONDS);
    state.position += state.velocity * dt;

    if (state.focusTarget !== null) {
      state.position += (state.focusTarget - state.position) * easeStep(dt, FOCUS_SECONDS);
    }
    position.set(state.position);
  });

  return (
    <div
      ref={wallRef}
      className={`${styles.wall}${className ? ` ${className}` : ''}`}
      style={{ height: contentHeight || undefined }}
      data-drifting={drifting || undefined}
      onBlur={() => {
        motionState.current.focusTarget = null;
      }}
      // Focusing a card out of view makes the browser scroll the wall to it (better than it
      // scrolling the page). The columns move it instead, so that scroll is undone before it shows.
      onScroll={(e) => {
        e.currentTarget.scrollTop = 0;
      }}
    >
      {columns.map((items, index) => (
        <Column
          key={index}
          items={items}
          position={position}
          wallHeight={wallHeight}
          repeat={drifting}
          getKey={getKey}
          renderItem={renderItem}
          onMeasure={measureCallbacks[index]}
          onHover={(hovering) => {
            motionState.current.hovering = hovering;
          }}
          onFocusCard={(target) => {
            motionState.current.focusTarget = target;
          }}
        />
      ))}
    </div>
  );
};

export default DriftColumns;
