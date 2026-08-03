/**
 * useKeyboardNavigation Hook
 * Manages arrow-key navigation, Enter selection, Escape close, and focus trapping.
 */

import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * @param {object} options
 * @param {boolean} options.isOpen - Whether the modal is open
 * @param {number} options.itemCount - Total number of selectable items
 * @param {Function} options.onSelect - Callback(index) when Enter is pressed
 * @param {Function} options.onClose - Callback when Escape is pressed
 * @param {Function} options.onFocusInput - Callback to focus the search input
 * @returns {{ selectedIndex: number, listRef: React.RefObject }}
 */
export function useKeyboardNavigation({
  isOpen,
  itemCount,
  onSelect,
  onClose,
  onFocusInput,
}) {
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const listRef = useRef(null);
  const itemRefs = useRef([]);

  // Reset selection when item count changes
  useEffect(() => {
    setSelectedIndex(itemCount > 0 ? 0 : -1);
  }, [itemCount]);

  // Scroll selected item into view
  useEffect(() => {
    if (selectedIndex >= 0 && itemRefs.current[selectedIndex]) {
      itemRefs.current[selectedIndex].scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [selectedIndex]);

  const handleKeyDown = useCallback(
    (e) => {
      if (!isOpen) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) => {
            const next = prev + 1;
            return next >= itemCount ? 0 : next;
          });
          break;

        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) => {
            const next = prev - 1;
            return next < 0 ? itemCount - 1 : next;
          });
          break;

        case 'Enter':
          e.preventDefault();
          if (selectedIndex >= 0 && selectedIndex < itemCount) {
            onSelect(selectedIndex);
          }
          break;

        case 'Escape':
          e.preventDefault();
          onClose();
          break;

        case 'Tab':
          // Focus trap: keep Tab cycling within the modal
          // The modal itself handles focus trapping via onKeyDown on the container
          break;

        case 'Home':
          e.preventDefault();
          setSelectedIndex(0);
          break;

        case 'End':
          e.preventDefault();
          setSelectedIndex(itemCount > 0 ? itemCount - 1 : -1);
          break;

        default:
          // Any printable character should focus the search input
          if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            onFocusInput?.();
          }
          break;
      }
    },
    [isOpen, itemCount, selectedIndex, onSelect, onClose, onFocusInput]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, handleKeyDown]);

  const setItemRef = useCallback((el, index) => {
    itemRefs.current[index] = el;
  }, []);

  return { selectedIndex, setSelectedIndex, listRef, setItemRef };
}

