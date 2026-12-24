/**
 * TextTabs.jsx: plain text tabs, the open one underlined (prayer times pages).
 * The panel of tab `x` needs id="pt-panel-x" and aria-labelledby="pt-tab-x".
 * With `panelId`, all tabs control that one panel. Arrow keys move.
 */

import { useRef } from 'react';

export default function TextTabs({ tabs, value, onChange, label, panelId }) {
  const refs = useRef({});

  function onKeyDown(e) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = tabs.findIndex((t) => t.id === value);
    const to = tabs[(i + step + tabs.length) % tabs.length].id;
    onChange(to);
    refs.current[to]?.focus();
  }

  return (
    <div className="pt-city-tabs" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
      {tabs.map((t) => (
        <button
          key={t.id}
          ref={(el) => { refs.current[t.id] = el; }}
          id={`pt-tab-${t.id}`}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          aria-controls={panelId || `pt-panel-${t.id}`}
          tabIndex={value === t.id ? 0 : -1}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
