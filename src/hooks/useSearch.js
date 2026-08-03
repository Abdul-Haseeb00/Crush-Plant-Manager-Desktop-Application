import { useState, useEffect, useRef, useCallback } from 'react';

const DEBOUNCE_MS = 300;

/**
 * @returns {{
 *   query: string,
 *   setQuery: Function,
 *   results: object,
 *   isLoading: boolean,
 *   error: string|null,
 *   isEmpty: boolean,
 *   recent: object,
 *   loadRecent: Function
 * }}
 */
export function useSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({
    customers: [],
    sales: [],
    payments: [],
    invoices: [],
    products: [],
  });
  const [recent, setRecent] = useState({
    customers: [],
    sales: [],
    invoices: [],
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const debounceRef = useRef(null);
  const abortRef = useRef(false);

  // Debounced search effect
  useEffect(() => {
    abortRef.current = false;

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    const trimmed = query.trim();

    if (!trimmed) {
      setResults({ customers: [], sales: [], payments: [], invoices: [], products: [] });
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    debounceRef.current = setTimeout(async () => {
      try {
        if (abortRef.current) return;

const response = await window.api.search.everything(trimmed);
        if (abortRef.current) return;

        if (response.success) {
          setResults(response.data);
        } else {
          setError(response.error || 'Search failed');
          setResults({ customers: [], sales: [], payments: [], invoices: [], products: [] });
        }
      } catch (err) {
        if (abortRef.current) return;
        console.error('[useSearch] Search error:', err);
        setError('Unable to perform search. Please try again.');
        setResults({ customers: [], sales: [], payments: [], invoices: [], products: [] });
      } finally {
        if (!abortRef.current) {
          setIsLoading(false);
        }
      }
    }, DEBOUNCE_MS);

    return () => {
      abortRef.current = true;
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query]);

  /**
   * Load recent records for empty state.
   */
  const loadRecent = useCallback(async () => {
    try {
    const response = await window.api.search.recent();
      if (response.success) {
        setRecent(response.data);
      }
    } catch (err) {
      console.error('[useSearch] Failed to load recent:', err);
    }
  }, []);

  const hasAnyResults = Object.values(results).some((arr) => arr.length > 0);
  const isEmpty = query.trim().length > 0 && !isLoading && !hasAnyResults && !error;

  return {
    query,
    setQuery,
    results,
    isLoading,
    error,
    isEmpty,
    recent,
    loadRecent,
  };
}