/**
 * SearchInput Component
 * The search input field inside the Command Palette modal.
 * Auto-focused when modal opens, supports keyboard shortcut badge.
 */

import React, { forwardRef, memo } from 'react';
import { Search, X } from 'lucide-react';

const SearchInput = memo(
  forwardRef(function SearchInput(
    { query, onChange, onClear, onClose, isLoading },
    ref
  ) {
    return (
      <div className="flex items-center gap-3 px-5 py-4 border-b border-outline-variant/50">
        <Search className="w-5 h-5 text-on-surface-variant shrink-0" aria-hidden="true" />
        <input
          ref={ref}
          type="text"
          value={query}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search customers, invoices, sales, payments, products..."
          className="flex-1 bg-transparent text-base text-on-surface placeholder:text-on-surface-variant/50 outline-none"
          aria-label="Search"
          aria-autocomplete="list"
          aria-controls="search-results-list"
          autoComplete="off"
          spellCheck="false"
        />

        {isLoading && (
          <div
            className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0"
            aria-label="Loading"
          />
        )}

        {query && !isLoading && (
          <button
            onClick={onClear}
            className="p-1 rounded-md hover:bg-surface-container-high text-on-surface-variant transition-colors"
            aria-label="Clear search"
            tabIndex={-1}
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono font-medium text-on-surface-variant bg-surface-container-high rounded border border-outline-variant/50 select-none">
          <span className="text-[10px]">ESC</span>
        </kbd>
      </div>
    );
  })
);

export default SearchInput;
