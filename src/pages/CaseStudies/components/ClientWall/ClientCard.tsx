import { useState, type MouseEvent } from 'react';
import { FiArrowRight } from 'react-icons/fi';
import type { EventType, WallEvent } from './clientWallData';
import styles from './ClientCard.module.css';

/** Each event type wears one of the four brand accents (on the card's back). */
const ACCENT: Record<EventType, 'coral' | 'teal' | 'lime' | 'pink'> = {
  'Sales Kickoff': 'coral',
  'Leadership Summit': 'teal',
  'User/Customer Conference': 'lime',
  'Industry Event': 'pink',
};

/** Flips on hover (mouse), tap (touch) or keyboard focus. The back takes its event type's
    colour wash, like the Pricing cards. */
function ClientCard({ event }: { event: WallEvent }) {
  const [flipped, setFlipped] = useState(false);

  const onClick = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('a')) return;
    setFlipped((f) => !f);
  };

  return (
    <li
      className={`${styles.card} ${styles[ACCENT[event.eventType]]}`}
      data-flipped={flipped || undefined}
      onClick={onClick}
      onMouseLeave={() => setFlipped(false)}
    >
      <div className={styles.cardInner}>
        <div className={styles.front}>
          <img src={event.logo} alt="" className={styles.logo} loading="lazy" />
          <button
            type="button"
            className={styles.flipButton}
            aria-label={`${event.name}: show event details`}
            aria-expanded={flipped}
          />
        </div>

        <div className={styles.back}>
          <p className={styles.backType}>{event.eventType}</p>
          <p className={styles.backClient}>{event.name}</p>
          <dl className={styles.meta}>
            <div>
              <dt>Attendance</dt>
              <dd>{event.attendance.toLocaleString('en-US')} attendees</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{event.location}</dd>
            </div>
          </dl>
          {event.video && (
            <a
              href={event.video}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.video}
            >
              Watch video
              <FiArrowRight aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </li>
  );
}

export default ClientCard;
