import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useScrollLock } from '@/hooks/useScrollLock';
import styles from './VideoLightbox.module.css';

interface VideoLightboxProps {
  src: string;
  /** What's playing, for screen readers. */
  label: string;
  poster?: string;
  onClose: () => void;
}

/**
 * A video playing large over the page, with sound and the browser's own controls. Mount it to
 * open it. Escape, the close button or a click outside the video closes it; the page behind can't
 * scroll or take focus meanwhile.
 */
const VideoLightbox = ({ src, label, poster, onClose }: VideoLightboxProps) => {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEscapeKey(onClose);
  useScrollLock(true);

  // Portalled outside #root, so this leaves only the lightbox reachable by keyboard. Focus goes to
  // the dialog, not the close button, which would open with a focus ring around it.
  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;
    root.inert = true;
    dialogRef.current?.focus();
    return () => {
      root.inert = false;
    };
  }, []);

  return createPortal(
    <div
      ref={dialogRef}
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      onClick={onClose}
    >
      <button
        type="button"
        className={styles.close}
        aria-label="Close video"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      >
        <FiX />
      </button>
      <div className={styles.content} onClick={(e) => e.stopPropagation()}>
        <video className={styles.video} src={src} poster={poster} autoPlay controls playsInline />
      </div>
    </div>,
    document.body
  );
};

export default VideoLightbox;
