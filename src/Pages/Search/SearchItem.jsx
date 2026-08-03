/**
 * SearchItem Component
 * Individual selectable search result item with icon, title, subtitle, meta.
 * Supports keyboard selection, hover, click, and text highlighting.
 */

import React, { memo } from 'react';
import SearchHighlight from './SearchHighlight';

/**
 * @param {object} props
 * @param {string} props.id - Unique item ID
 * @param {React.ReactNode} props.icon - Lucide icon component
 * @param {string} props.title - Primary text
 * @param {string} [props.subtitle] - Secondary text
 * @param {string} [props.meta] - Right-aligned meta info (amount, status, etc.)
 * @param {string} [props.badge] - Optional status badge
 * @param {boolean} props.isSelected - Whether this item is keyboard-selected
 * @param {string} props.query - Current search query for highlighting
 * @param {Function} props.onClick - Click handler
 * @param {Function} props.onMouseEnter - Hover handler
 * @param {React.Ref} props.itemRef - Ref callback for scrolling
 */
const SearchItem = memo(function SearchItem({
  icon: Icon,
  title,
  subtitle,
  meta,
  badge,
  isSelected,
  query,
  onClick,
  onMouseEnter,
  itemRef,
}) {
  return (
    <div
      ref={itemRef}
      role="option"
      aria-selected={isSelected}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      className={[
        'flex items-center gap-3 px-5 py-3 cursor-pointer transition-all duration-150',
        'border-l-4',
        isSelected
          ? 'bg-primary/5 border-l-primary'
          : 'bg-transparent border-l-transparent hover:bg-surface-container-low',
      ].join(' ')}
    >
      {/* Icon */}
      <div
        className={[
          'flex items-center justify-center w-9 h-9 rounded-lg shrink-0',
          isSelected ? 'bg-primary/10 text-primary' : 'bg-surface-container-high text-on-surface-variant',
        ].join(' ')}
      >
        <Icon className="w-4.5 h-4.5" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-on-surface truncate">
            <SearchHighlight text={title} query={query} />
          </p>
          {badge && (
            <span
              className={[
                'text-[10px] px-1.5 py-0.5 rounded-full font-medium uppercase tracking-wider shrink-0',
                badge === 'Paid'
                  ? 'bg-success/10 text-success'
                  : badge === 'Partially Paid'
                  ? 'bg-warning/10 text-warning'
                  : badge === 'Unpaid'
                  ? 'bg-error/10 text-error'
                  : 'bg-surface-container-high text-on-surface-variant',
              ].join(' ')}
            >
              {badge}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="text-xs text-on-surface-variant truncate mt-0.5">
            <SearchHighlight text={subtitle} query={query} />
          </p>
        )}
      </div>

      {/* Meta */}
      {meta && (
        <div className="text-right shrink-0">
          <p className="text-xs font-mono font-semibold text-on-surface">
            <SearchHighlight text={meta} query={query} />
          </p>
        </div>
      )}
    </div>
  );
});

export default SearchItem;