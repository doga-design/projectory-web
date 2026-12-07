import { useLayoutEffect, type RefObject } from 'react';

/** Room the fixed navbar takes at the top of the screen; in-page links leave the same. */
const NAV_CLEARANCE = 100;
/** Breathing room left under the block. */
const BOTTOM_SPACE = 30;
/** Below this the stage stops shrinking, and a very short screen scrolls instead. */
const MIN_STAGE = 260;

/**
 * Keeps a block of content on screen below the navbar by setting `--stage-h` on it: the height
 * its stage (the one part that can give) may take, after everything else in the block. Only the
 * block counts, not the section's header above it, which scrolls by first. The block keeps its
 * natural height, so a tall screen gets no empty space.
 */
export function useStageHeight(
  blockRef: RefObject<HTMLElement | null>,
  stageRef: RefObject<HTMLElement | null>
) {
  useLayoutEffect(() => {
    const block = blockRef.current;
    const stage = stageRef.current;
    if (!block || !stage) return;

    const fit = () => {
      const rest = block.offsetHeight - stage.offsetHeight;
      const room = window.innerHeight - NAV_CLEARANCE - BOTTOM_SPACE - rest;
      block.style.setProperty('--stage-h', `${Math.max(MIN_STAGE, Math.round(room))}px`);
    };

    fit();
    // The block resizes as the stage does, and again if its copy rewraps; this settles in a step
    // or two, as the copy only rewraps a line at a time.
    const observer = new ResizeObserver(fit);
    observer.observe(block);
    window.addEventListener('resize', fit);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [blockRef, stageRef]);
}
