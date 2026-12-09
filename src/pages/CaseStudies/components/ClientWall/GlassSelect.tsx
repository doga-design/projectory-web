import { useEffect, useId, useState } from 'react';
import { FiChevronDown } from 'react-icons/fi';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import styles from './GlassSelect.module.css';

/** Where a click counts as inside an open menu: its trigger and its list. */
const MENU_AREA = '[data-glass-select]';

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
export default function GlassSelect<T extends string>({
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
    <div className={styles.anchor} data-glass-select data-id={menuId}>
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
