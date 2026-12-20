/**
 * components/SelectMenu.jsx — a small dropdown (custom listbox).
 *
 * A native <select> can't style its open list, so this draws its own.
 * Used for the madhab on the Prayer Times widget and the translation on the
 * Quran topic pages, so both look the same.
 *
 * Props:
 *   id        unique id prefix (the list and options get ids from it)
 *   label     short muted text shown before the value, e.g. "Madhab"
 *   options   [{ id, label, hint? }]
 *   value     the chosen option's id
 *   onChange  called with the chosen option's id
 *
 * Keyboard: arrows/Home/End move, Enter/Space choose, Escape/Tab close.
 */

import { useEffect, useRef, useState } from 'react';
import { IconCheck, IconChevronDown } from '@tabler/icons-react';
import './SelectMenu.css';

export default function SelectMenu({ id, label, options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const btnRef = useRef(null);
  const listRef = useRef(null);
  const selectedIndex = Math.max(0, options.findIndex((o) => o.id === value));
  const current = options[selectedIndex];
  const listId = `${id}-listbox`;

  // Close on a tap/click outside
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  // On open: start on the chosen option and move focus into the list
  useEffect(() => {
    if (open) {
      setActive(selectedIndex);
      listRef.current?.focus();
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  function choose(o) {
    onChange(o.id);
    setOpen(false);
    btnRef.current?.focus();
  }

  function onButtonKey(e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
    }
  }

  function onListKey(e) {
    const last = options.length - 1;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(last, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(last); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(options[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); btnRef.current?.focus(); }
    else if (e.key === 'Tab') setOpen(false);
  }

  return (
    <div className="select-menu" ref={rootRef}>
      <button
        ref={btnRef}
        type="button"
        className="select-menu-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onButtonKey}
      >
        {label && <span className="select-menu-label">{label}</span>}
        <span className="select-menu-value">{current?.label}</span>
        <IconChevronDown size={15} stroke={2} aria-hidden="true" className="select-menu-chevron" />
      </button>

      {open && (
        <ul
          id={listId}
          ref={listRef}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${id}-opt-${options[active].id}`}
          className="select-menu-list"
          onKeyDown={onListKey}
        >
          {options.map((o, i) => {
            const selected = o.id === value;
            return (
              <li
                key={o.id}
                id={`${id}-opt-${o.id}`}
                role="option"
                aria-selected={selected}
                className={`select-menu-option${i === active ? ' is-active' : ''}${selected ? ' is-selected' : ''}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(o)}
              >
                <span className="select-menu-option-text">
                  <span className="select-menu-option-name">{o.label}</span>
                  {o.hint && <span className="select-menu-option-hint">{o.hint}</span>}
                </span>
                {selected && <IconCheck size={16} stroke={2.2} aria-hidden="true" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
