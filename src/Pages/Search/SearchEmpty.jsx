/**
 * SearchEmpty Component
 * Displayed when no results match the query.
 */

import React, { memo } from 'react';
import { FileSearch } from 'lucide-react';

const SearchEmpty = memo(function SearchEmpty({ query }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-surface-container-high flex items-center justify-center mb-4">
        <FileSearch className="w-8 h-8 text-on-surface-variant/40" />
      </div>
      <p className="text-sm font-medium text-on-surface mb-1">
        No matching records found
      </p>
      <p className="text-xs text-on-surface-variant/60 max-w-xs">
        We could not find anything matching "<span className="font-mono text-on-surface-variant">{query}</span>".
        Try a different keyword or check your spelling.
      </p>
    </div>
  );
});

export default SearchEmpty;