/**
 * components/ListSearch.jsx — The search field above the Surah and Juz lists,
 * so both pages look and behave the same. Styles: ListSearch.css (also the
 * .list-toolbar row, .list-count and the .list-empty box around it).
 *
 * Esc clears the field; Enter calls onEnter (open the top result).
 */

import { IconSearch, IconX } from '@tabler/icons-react';
import './ListSearch.css';

export default function ListSearch({ value, onChange, onEnter, label, placeholder }) {
  function onKeyDown(e) {
    if (e.key === 'Escape' && value) {
      e.preventDefault();
      onChange('');
    } else if (e.key === 'Enter' && value.trim() && onEnter) {
      e.preventDefault();
      onEnter();
    }
  }

  return (
    <div className="list-search" role="search">
      <IconSearch size={18} stroke={1.75} className="list-search-icon" aria-hidden="true" />
      <input
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
      />
      {value && (
        <button type="button" className="list-search-clear" aria-label="Clear search" onClick={() => onChange('')}>
          <IconX size={16} stroke={2} />
        </button>
      )}
    </div>
  );
}
