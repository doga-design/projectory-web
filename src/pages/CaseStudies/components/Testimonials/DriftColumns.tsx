import { useEffect, useRef, useState, type ReactNode } from 'react';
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
/** How quickly a wheel turn, or a keyboard-focused card, is brought into place. Seconds. */
const SCROLL_SECONDS = 0.12;
/** Where a keyboard-focused card is brought to, from the top of the wall. */
const FOCUS_INSET = 40;

/** Share of the way to a target to cover this frame, whatever the frame rate. */
const easeStep = (dt: number, seconds: number) => 1 - Math.exp(-dt / seconds);
/** Remainder that's never negative, so the wall can be scrolled back past its start. */
const wrap = (value: number, size: number) => ((value % size) + size) % size;

interface DriftColumnsProps<T> {
  columns: readonly (readonly T[])[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  /** Pushes every column down this far, in px, as an entrance can. */
  offset?: MotionValue<number>;
  className?: string;
}

/** One column: its set repeated to fill the wall, lifted by the shared position and wrapped by its
    own height, so columns of different heights each loop without a seam. */
const Column = <T,>({
  items,
  position,
  offset,
  wallHeight,
  getKey,
  renderItem,
  onHover,
  onFocusCard,
}: {
  items: readonly T[];
  position: MotionValue<number>;
  offset: MotionValue<number>;
  wallHeight: number;
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  onHover: (hovering: boolean) => void;
  /** A card was focused from the keyboard: the position that brings it into view. */
  onFocusCard: (target: number) => void;
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const firstSetRef = useRef<HTMLUListElement>(null);
  const [setHeight, setSetHeight] = useState(0);
  const y = useTransform(() => offset.get() - (setHeight ? wrap(position.get(), setHeight) : 0));

  // One set and the gap after it is the distance the column can wrap by without a visible jump.
  useEffect(() => {
    const track = trackRef.current;
    const firstSet = firstSetRef.current;
    if (!track || !firstSet) return;
    const measure = () =>
      setSetHeight(firstSet.offsetHeight + parseFloat(getComputedStyle(track).rowGap || '0'));
    const observer = new ResizeObserver(measure);
    observer.observe(firstSet);
    return () => observer.disconnect();
  }, []);

  // Enough to still fill the wall when the column is a whole set along.
  const copies = setHeight ? Math.ceil(wallHeight / setHeight) + 1 : 1;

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
 * Side-by-side columns of cards that drift slowly upwards forever. The mouse wheel scrolls them,
 * either way, without end; they ease to a stop while a card is hovered. Only the first copy of
 * each column is exposed to keyboards and screen readers.
 */
const DriftColumns = <T,>({
  columns,
  getKey,
  renderItem,
  offset,
  className,
}: DriftColumnsProps<T>) => {
  const wallRef = useRef<HTMLDivElement>(null);
  const [wallHeight, setWallHeight] = useState(0);
  const position = useMotionValue(0);
  const noOffset = useMotionValue(0);
  const inView = useInView(wallRef);
  const reducedMotion = useReducedMotion();

  // Per-frame state, kept out of React so the wall never re-renders as it moves.
  const motionState = useRef({
    position: 0,
    velocity: 0,
    /** Wheel travel not yet played out. */
    pending: 0,
    hovering: false,
    focusTarget: null as number | null,
  });

  useEffect(() => {
    const wall = wallRef.current;
    if (!wall) return;
    const observer = new ResizeObserver(() => setWallHeight(wall.clientHeight));
    observer.observe(wall);

    // Not passive: the wheel scrolls the wall, not the page.
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const state = motionState.current;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? wall.clientHeight : 1;
      state.pending += e.deltaY * unit;
      state.focusTarget = null;
    };
    wall.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      observer.disconnect();
      wall.removeEventListener('wheel', onWheel);
    };
  }, []);

  useAnimationFrame((_, delta) => {
    if (!inView) return;
    const state = motionState.current;
    // A long frame (a background tab coming back) shouldn't throw the wall forward.
    const dt = Math.min(delta, 50) / 1000;

    const target = reducedMotion || state.hovering || state.focusTarget !== null ? 0 : DRIFT_SPEED;
    state.velocity += (target - state.velocity) * easeStep(dt, EASE_SECONDS);
    const wheelStep = state.pending * easeStep(dt, SCROLL_SECONDS);
    state.pending -= wheelStep;
    state.position += state.velocity * dt + wheelStep;

    if (state.focusTarget !== null) {
      state.position += (state.focusTarget - state.position) * easeStep(dt, SCROLL_SECONDS);
    }
    position.set(state.position);
  });

  return (
    <div
      ref={wallRef}
      className={`${styles.wall}${className ? ` ${className}` : ''}`}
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
          offset={offset ?? noOffset}
          wallHeight={wallHeight}
          getKey={getKey}
          renderItem={renderItem}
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
