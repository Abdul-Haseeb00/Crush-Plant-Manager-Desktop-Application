/**
 * SearchModal Component
 * The main Command Palette modal. Handles open/close, focus trap,
 * keyboard shortcuts (Ctrl+K), and orchestrates all search sub-components.
 */

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  memo,
} from 'react';
import { useNavigate } from 'react-router-dom';
import SearchInput from './SearchInput';
import SearchResults from './SearchResults';
import SearchRecent from './SearchRecent';
import { useSearch } from '../../hooks/useSearch';
import { useKeyboardNavigation } from '../../hooks/useKeyboardNavigation';

const SearchModal = memo(function SearchModal() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const modalRef = useRef(null);
  const firstFocusableRef = useRef(null);
  const lastFocusableRef = useRef(null);

  const {
    query,
    setQuery,
    results,
    isLoading,
    error,
    isEmpty,
    recent,
    loadRecent,
  } = useSearch();

  // Calculate total items for keyboard navigation
  const totalItems = Object.values(results).reduce(
    (sum, arr) => sum + arr.length,
    0
  );

  const handleNavigate = useCallback(
    (route) => {
      navigate(route);
      handleClose();
    },
    [navigate]
  );

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setQuery('');
  }, [setQuery]);

  const handleSelect = useCallback(
    (index) => {
      // Find the item at this index and navigate
      let currentIdx = -1;
      for (const category of Object.keys(results)) {
        const arr = results[category];
        if (index >= currentIdx + 1 && index <= currentIdx + arr.length) {
          const item = arr[index - currentIdx - 1];
          const routeMap = {
            customers: `/customers/${item.id}`,
            invoices: `/sales/${item.id}`,
            sales: `/sales/${item.id}`,
            payments: `/payments/${item.id}`,
            products: `/products/${item.id}`,
          };
          handleNavigate(routeMap[category] || '/');
          return;
        }
        currentIdx += arr.length;
      }
    },
    [results, handleNavigate]
  );

  const handleFocusInput = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  const { selectedIndex, setSelectedIndex, setItemRef } = useKeyboardNavigation({
    isOpen,
    itemCount: totalItems,
    onSelect: handleSelect,
    onClose: handleClose,
    onFocusInput: handleFocusInput,
  });

  // Open modal on Ctrl+K / Cmd+K
  useEffect(() => {
    const handleGlobalKey = (e) => {
      const isMod = e.ctrlKey || e.metaKey;
      if (isMod && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setIsOpen((prev) => {
          if (!prev) {
            loadRecent();
          }
          return !prev;
        });
      }
    };

    document.addEventListener('keydown', handleGlobalKey);
    return () => document.removeEventListener('keydown', handleGlobalKey);
  }, [loadRecent]);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen) {
      // Small delay to allow transition to start
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Focus trap
  useEffect(() => {
    if (!isOpen) return;

    const handleFocusTrap = (e) => {
      if (e.key !== 'Tab') return;

      const focusables = modalRef.current?.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusables?.length) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleFocusTrap);
    return () => document.removeEventListener('keydown', handleFocusTrap);
  }, [isOpen]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Expose open method globally for Header click
  useEffect(() => {
    window.__openSearchModal = () => {
      loadRecent();
      setIsOpen(true);
    };
    return () => {
      delete window.__openSearchModal;
    };
  }, [loadRecent]);

  if (!isOpen) return null;

  const showRecent = !query.trim() && !isLoading;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Universal search"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-sm transition-opacity duration-200"
        aria-hidden="true"
      />

      {/* Modal */}
      <div
        ref={modalRef}
        className="relative w-full max-w-2xl bg-surface-container-lowest rounded-2xl shadow-2xl border border-outline-variant/50 overflow-hidden transition-all duration-200 scale-100"
        style={{ animation: 'searchModalIn 200ms ease-out' }}
      >
        {/* Search Input */}
        <SearchInput
          ref={inputRef}
          query={query}
          onChange={setQuery}
          onClear={() => {
            setQuery('');
            inputRef.current?.focus();
          }}
          onClose={handleClose}
          isLoading={isLoading}
        />

        {/* Error State */}
        {error && (
          <div className="px-5 py-3 bg-error/5 border-b border-error/10">
            <p className="text-xs text-error font-medium">{error}</p>
          </div>
        )}

        {/* Results or Recent */}
        {showRecent ? (
          <SearchRecent recent={recent} onNavigate={handleNavigate} />
        ) : (
          <SearchResults
            results={results}
            query={query}
            isLoading={isLoading}
            isEmpty={isEmpty}
            selectedIndex={selectedIndex}
            setSelectedIndex={setSelectedIndex}
            setItemRef={setItemRef}
            onNavigate={handleNavigate}
          />
        )}

        {/* Footer hint */}
        <div className="flex items-center justify-between px-5 py-2.5 bg-surface-container-low/60 border-t border-outline-variant/30">
          <div className="flex items-center gap-3 text-[10px] text-on-surface-variant/60">
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 bg-surface-container-high rounded border border-outline-variant/40 font-mono text-[9px]">↑↓</kbd>
              <span>Navigate</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 bg-surface-container-high rounded border border-outline-variant/40 font-mono text-[9px]">↵</kbd>
              <span>Select</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 bg-surface-container-high rounded border border-outline-variant/40 font-mono text-[9px]">esc</kbd>
              <span>Close</span>
            </span>
          </div>
          <span className="text-[10px] text-on-surface-variant/40">
            CrushPlant Pro Search
          </span>
        </div>
      </div>

      {/* Inline keyframe animation */}
      <style>{`
        @keyframes searchModalIn {
          from {
            opacity: 0;
            transform: scale(0.96) translateY(-8px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
      `}</style>
    </div>
  );
});

export default SearchModal;