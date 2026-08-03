import { useState } from 'react';
import { Search, Minus, Square, X, Command } from 'lucide-react';

const Header = () => {
  const [searchFocused, setSearchFocused] = useState(false);

  const isElectron = typeof window !== 'undefined' && window.api;

  const openSearch = () => {
    if (window.__openSearchModal) {
      window.__openSearchModal();
    }
  };

  return (
    <header className="h-14 w-full flex items-center justify-between px-6 bg-surface-container-lowest border-b border-outline-variant shadow-sm sticky top-0 z-40 select-none app-region-drag">
      {/* Search */}
      <div className="flex-1 max-w-xl app-region-no-drag">
        <button
          onClick={openSearch}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
          className={[
            "flex items-center w-full px-4 py-2 rounded-lg border transition-all text-left group",
            searchFocused
              ? "bg-white border-primary ring-2 ring-primary/20"
              : "bg-surface-container-low border-transparent hover:bg-surface-container",
          ].join(" ")}
          aria-label="Open search"
        >
          <Search className="w-5 h-5 mr-3 text-on-surface-variant shrink-0" />

          <span className="flex-1 text-sm text-on-surface-variant">
            Search sales, invoices, customers...
          </span>

          <kbd className="hidden sm:flex items-center gap-1 px-2 py-1 text-[10px] font-mono rounded border border-outline-variant bg-surface-container-high text-on-surface-variant">
            <Command className="w-3 h-3" />
            K
          </kbd>
        </button>
      </div>

      {/* Window Controls */}
      {isElectron && (
        <div className="flex items-center ml-5 app-region-no-drag">
          <div className="h-6 w-px bg-outline-variant mr-2" />

          <button
            onClick={() => window.api.window.minimize()}
            className="p-2 rounded-md text-on-surface-variant hover:bg-surface-container-high transition-colors"
            title="Minimize"
          >
            <Minus className="w-4 h-4" />
          </button>

          <button
            onClick={() => window.api.window.maximize()}
            className="p-2 rounded-md text-on-surface-variant hover:bg-surface-container-high transition-colors"
            title="Maximize"
          >
            <Square className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => window.api.window.close()}
            className="p-2 rounded-md text-on-surface-variant hover:bg-red-500 hover:text-white transition-colors"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </header>
  );
};

export default Header;