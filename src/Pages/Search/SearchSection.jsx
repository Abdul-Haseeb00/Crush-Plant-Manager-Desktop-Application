/**
 * SearchSection Component
 * Groups search results under a category heading (Customers, Invoices, etc.)
 */

import React, { memo } from 'react';

const SearchSection = memo(function SearchSection({ title, count, children }) {
  if (!children || (Array.isArray(children) && children.length === 0)) {
    return null;
  }

  return (
    <div role="group" aria-label={title}>
      <div className="flex items-center justify-between px-5 py-2 bg-surface-container-low/50">
        <h3 className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">
          {title}
        </h3>
        {count > 0 && (
          <span className="text-[10px] font-mono text-on-surface-variant/60 bg-surface-container-high px-1.5 py-0.5 rounded">
            {count}
          </span>
        )}
      </div>
      <div className="divide-y divide-outline-variant/30">{children}</div>
    </div>
  );
});

export default SearchSection;