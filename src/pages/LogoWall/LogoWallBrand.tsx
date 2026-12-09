import { useEffect, useId, useMemo, useState } from 'react';
import { FiChevronDown } from 'react-icons/fi';
import { coralBurgundy, teal } from '@/assets/images/shapes/floaters';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { eventTypes, industries, wallEvents, type EventType, type Industry } from './logoWallData';
import BrandCard from './BrandCard';
import styles from './LogoWallBrand.module.css';

/** Where a click counts as inside an open menu: its trigger and its list. */
const MENU_AREA = '[data-wall-menu]';

type SelectProps<T extends string> = {
  allLabel: string;
  label: string;
  options: readonly T[];
  value: T | null;
  countFor: (option: T | null) => number;
  onChange: (option: T | null) => void;
};

/** The Products page's objective dropdown (glass trigger, glass menu, white selected row),
    as a single-choice filter. */
function GlassSelect<T extends string>({
  allLabel,
  label,
  options,
  value,
  countFor,
  onChange,
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  useEscapeKey(() => setOpen(false), open);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest(`${MENU_AREA}[data-id="${menuId}"]`)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, menuId]);

  const choose = (option: T | null) => {
    onChange(option);
    setOpen(false);
  };

  const rows: (T | null)[] = [null, ...options];

  return (
    <div className={styles.anchor} data-wall-menu data-id={menuId}>
      <button
        type="button"
        className={`${styles.trigger}${value ? ` ${styles.triggerActive}` : ''}`}
        aria-label={`${label}: ${value ?? allLabel}`}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
      >
        {value ?? allLabel}
        <FiChevronDown
          className={`${styles.chevron}${open ? ` ${styles.chevronOpen}` : ''}`}
          aria-hidden
        />
      </button>

      {open && (
        <div id={menuId} className={styles.menu} role="listbox" aria-label={label}>
          {rows.map((option) => {
            const count = countFor(option);
            const selected = option === value;
            return (
              <button
                key={option ?? 'all'}
                type="button"
                role="option"
                aria-selected={selected}
                disabled={count === 0 && !selected}
                className={`${styles.option}${selected ? ` ${styles.filled}` : ''}`}
                onClick={() => choose(option)}
              >
                <span>{option ?? allLabel}</span>
                <span className={styles.count}>{count}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** EXPERIMENT, layout B: centred brand header with floaters, glass dropdown filters, and a
    four-up wall of flip cards. */
const LogoWallBrand = () => {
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

  // Each option's count respects the other filter.
  const typeCount = (t: EventType | null) =>
    wallEvents.filter((e) => (!t || e.eventType === t) && (!industry || e.industry === industry))
      .length;
  const industryCount = (i: Industry | null) =>
    wallEvents.filter((e) => (!i || e.industry === i) && (!type || e.eventType === type)).length;

  const filtered = type !== null || industry !== null;

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <img
            src={teal}
            alt=""
            className={`${styles.floater} ${styles.floaterLeft}`}
            aria-hidden
          />
          <img
            src={coralBurgundy}
            alt=""
            className={`${styles.floater} ${styles.floaterRight}`}
            aria-hidden
          />
          <p className={styles.eyebrow}>Our Clients</p>
          <h1 className={styles.title}>{total} Voices Find Yours</h1>
          <p className={styles.lede}>
            Every logo is an event we helped bring to life. Hover or tap a card to see what we did
            there.
          </p>
        </header>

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
              <BrandCard key={event.id} event={event} />
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>No events match these filters.</p>
        )}
      </div>
    </main>
  );
};

export default LogoWallBrand;
