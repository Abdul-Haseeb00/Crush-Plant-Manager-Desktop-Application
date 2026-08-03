/**
 * SearchLoading Component
 * Skeleton loading state shown while search is in progress.
 */

import React, { memo } from 'react';

const SearchLoading = memo(function SearchLoading() {
  return (
    <div className="px-5 py-6 space-y-4" aria-label="Loading search results">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 animate-pulse">
          <div className="w-9 h-9 rounded-lg bg-surface-container-high shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 bg-surface-container-high rounded w-3/4" />
            <div className="h-2.5 bg-surface-container-high rounded w-1/2" />
          </div>
          <div className="w-16 h-3 bg-surface-container-high rounded shrink-0" />
        </div>
      ))}
    </div>
  );
});

export default SearchLoading;