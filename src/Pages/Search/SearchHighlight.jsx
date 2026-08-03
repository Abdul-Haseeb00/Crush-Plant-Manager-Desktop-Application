/**
 * SearchHighlight Component
 * Highlights matching substrings within text using the search query.
 * Memoized for performance.
 */

import React, { memo } from 'react';

/**
 * Escapes special regex characters in a string.
 */
function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * @param {object} props
 * @param {string} props.text - The text to display
 * @param {string} props.query - The search query to highlight
 * @param {string} [props.className] - Additional classes for non-matching text
 * @param {string} [props.highlightClassName] - Classes for highlighted spans
 */
const SearchHighlight = memo(function SearchHighlight({
  text = '',
  query = '',
  className = '',
  highlightClassName = 'bg-primary/20 text-primary font-semibold rounded px-0.5',
}) {
  if (!query || !text) {
    return <span className={className}>{text}</span>;
  }

  const normalizedQuery = escapeRegExp(query.trim());
  if (!normalizedQuery) {
    return <span className={className}>{text}</span>;
  }

  const regex = new RegExp(`(${normalizedQuery})`, 'gi');
  const parts = String(text).split(regex);

  return (
    <span className={className}>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} className={highlightClassName}>
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </span>
  );
});

export default SearchHighlight;