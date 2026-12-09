import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import BrandCard from './BrandCard';
import LogoWallBrand from './LogoWallBrand';
import {
  eventTypes,
  industries,
  wallEvents,
  type EventType,
  type Industry,
  type WallEvent,
} from './logoWallData';
import styles from './LogoWall.module.css';

type GroupProps<T extends string> = {
  title: string;
  accent: 'teal' | 'lime';
  options: readonly T[];
  selected: Set<T>;
  countFor: (option: T) => number;
  onToggle: (option: T) => void;
};

function FilterGroup<T extends string>({
  title,
  accent,
  options,
  selected,
  countFor,
  onToggle,
}: GroupProps<T>) {
  return (
    <fieldset className={styles.group} data-accent={accent}>
      <legend className={styles.groupTitle}>{title}</legend>
      <ul className={styles.options}>
        {options.map((option) => {
          const count = countFor(option);
          return (
            <li key={option}>
              <label className={styles.option} data-empty={count === 0 || undefined}>
                <input
                  type="checkbox"
                  className={styles.checkbox}
                  checked={selected.has(option)}
                  disabled={count === 0 && !selected.has(option)}
                  onChange={() => onToggle(option)}
                />
                <span className={styles.optionLabel}>{option}</span>
                <span className={styles.count}>{count}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

const toggleIn = <T,>(set: Set<T>, value: T) => {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
};

/** Within a group, any ticked option matches; across groups, all must. */
const matches = (event: WallEvent, types: Set<EventType>, inds: Set<Industry>) =>
  (types.size === 0 || types.has(event.eventType)) && (inds.size === 0 || inds.has(event.industry));

/** EXPERIMENT: the "Our Clients" logo wall from the mockup, with working filters. Unlinked. */
const LogoWallSidebar = () => {
  const [types, setTypes] = useState<Set<EventType>>(new Set());
  const [inds, setInds] = useState<Set<Industry>>(new Set());

  const visible = useMemo(() => wallEvents.filter((e) => matches(e, types, inds)), [types, inds]);
  const total = wallEvents.length;
  const filtered = types.size > 0 || inds.size > 0;

  // Each option's count respects the other group's filter, so it says what ticking it would add.
  const typeCount = (t: EventType) =>
    wallEvents.filter((e) => e.eventType === t && matches(e, new Set(), inds)).length;
  const industryCount = (i: Industry) =>
    wallEvents.filter((e) => e.industry === i && matches(e, types, new Set())).length;

  const clear = () => {
    setTypes(new Set());
    setInds(new Set());
  };

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>Our Clients</p>
          <h1 className={styles.title}>{total} Voices Find Yours</h1>
        </header>

        <div className={styles.layout}>
          <aside className={styles.filters} aria-label="Filter events">
            <FilterGroup
              title="Event Type"
              accent="teal"
              options={eventTypes}
              selected={types}
              countFor={typeCount}
              onToggle={(t) => setTypes((s) => toggleIn(s, t))}
            />
            <FilterGroup
              title="Industry"
              accent="lime"
              options={industries}
              selected={inds}
              countFor={industryCount}
              onToggle={(i) => setInds((s) => toggleIn(s, i))}
            />
          </aside>

          <section className={styles.results} aria-live="polite">
            <p className={styles.summary}>
              {filtered ? (
                <>
                  <strong>{visible.length}</strong> of {total} events
                  <button type="button" className={styles.clear} onClick={clear}>
                    Clear filters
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
          </section>
        </div>
      </div>
    </main>
  );
};

const LAYOUTS = [
  { key: 'sidebar', label: 'A · Sidebar' },
  { key: 'brand', label: 'B · Brand' },
] as const;

/** EXPERIMENT: switch layouts with the floating control (or ?layout=brand). */
const LogoWall = () => {
  const [params, setParams] = useSearchParams();
  const layout = params.get('layout') === 'brand' ? 'brand' : 'sidebar';

  return (
    <>
      {layout === 'brand' ? <LogoWallBrand /> : <LogoWallSidebar />}
      <div className={styles.layoutSwitch} role="group" aria-label="Layout">
        {LAYOUTS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={layout === key}
            onClick={() => setParams(key === 'brand' ? { layout: 'brand' } : {}, { replace: true })}
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
};

export default LogoWall;
