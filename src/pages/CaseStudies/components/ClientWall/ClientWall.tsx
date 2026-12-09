import { useMemo, useState } from 'react';
import SectionHeader from '../SectionHeader/SectionHeader';
import ClientCard from './ClientCard';
import GlassSelect from './GlassSelect';
import {
  eventTypes,
  industries,
  wallEvents,
  type EventType,
  type Industry,
} from './clientWallData';
import styles from './ClientWall.module.css';

/** Every event as a client logo, filtered by event type and industry from two glass dropdowns.
    Hovering or tapping a logo flips it to the event's details. */
const ClientWall = () => {
  const [type, setType] = useState<EventType | null>(null);
  const [industry, setIndustry] = useState<Industry | null>(null);

  const visible = useMemo(
    () =>
      wallEvents.filter(
        (e) => (!type || e.eventType === type) && (!industry || e.industry === industry)
      ),
    [type, industry]
  );
  const total = wallEvents.length;
  const filtered = type !== null || industry !== null;

  // Each option's count respects the other filter.
  const typeCount = (t: EventType | null) =>
    wallEvents.filter((e) => (!t || e.eventType === t) && (!industry || e.industry === industry))
      .length;
  const industryCount = (i: Industry | null) =>
    wallEvents.filter((e) => (!i || e.industry === i) && (!type || e.eventType === type)).length;

  return (
    <section className={styles.section}>
      <SectionHeader eyebrow="Our Clients" title={`${total} Voices\nFind Yours`} accent="lime" />

      <div className={styles.body}>
        <div className={styles.filterBar}>
          <GlassSelect
            allLabel="All Event Types"
            label="Event type"
            options={eventTypes}
            value={type}
            countFor={typeCount}
            onChange={setType}
          />
          <GlassSelect
            allLabel="All Industries"
            label="Industry"
            options={industries}
            value={industry}
            countFor={industryCount}
            onChange={setIndustry}
          />
        </div>

        <p className={styles.summary} aria-live="polite">
          {filtered ? (
            <>
              Showing <strong>{visible.length}</strong> of {total} events
              <button
                type="button"
                className={styles.clear}
                onClick={() => {
                  setType(null);
                  setIndustry(null);
                }}
              >
                Clear
              </button>
            </>
          ) : (
            <>
              All <strong>{total}</strong> events
            </>
          )}
        </p>

        {visible.length > 0 ? (
          <ul className={styles.grid}>
            {visible.map((event) => (
              <ClientCard key={event.id} event={event} />
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>No events match these filters.</p>
        )}
      </div>
    </section>
  );
};

export default ClientWall;
