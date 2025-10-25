/**
 * React hooks for stops database
 */

import { useState, useEffect, useCallback } from 'react';
import { loadStopsDatabase, searchStopsByName, getStopByCode, getStopsDatabaseStatus } from '../utils/stop-database';
import type { ProcessedBusStop } from '../types/oasa-api.types';

/**
 * Hook to manage stops database loading
 */
export function useStopsDatabase() {
  const [status, setStatus] = useState(getStopsDatabaseStatus());

  useEffect(() => {
    const initDatabase = async () => {
      if (!status.isLoaded && !status.isLoading) {
        try {
          await loadStopsDatabase();
          setStatus(getStopsDatabaseStatus());
        } catch (error) {
          console.error('Failed to load stops database:', error);
        }
      }
    };

    initDatabase();

    // Update status periodically during loading
    const interval = setInterval(() => {
      const currentStatus = getStopsDatabaseStatus();
      if (currentStatus.isLoading !== status.isLoading || 
          currentStatus.isLoaded !== status.isLoaded ||
          currentStatus.totalStops !== status.totalStops) {
        setStatus(currentStatus);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [status.isLoaded, status.isLoading]);

  return status;
}

/**
 * Hook for searching stops by name with debouncing
 */
export function useStopSearch(query: string, maxResults: number = 20, debounceMs: number = 300) {
  const [results, setResults] = useState<ProcessedBusStop[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const databaseStatus = useStopsDatabase();

  const search = useCallback(
    async (searchQuery: string) => {
      if (!databaseStatus.isLoaded || !searchQuery.trim()) {
        setResults([]);
        return;
      }

      setIsSearching(true);
      
      // Add small delay to simulate search (and avoid blocking UI)
      await new Promise(resolve => setTimeout(resolve, 50));
      
      const searchResults = searchStopsByName(searchQuery, maxResults);
      setResults(searchResults);
      setIsSearching(false);
    },
    [databaseStatus.isLoaded, maxResults]
  );

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      search(query);
    }, debounceMs);

    return () => clearTimeout(timeoutId);
  }, [query, search, debounceMs]);

  return {
    results,
    isSearching,
    canSearch: databaseStatus.isLoaded
  };
}

/**
 * Hook to get stop by code
 */
export function useStopByCode(code: string) {
  const [stop, setStop] = useState<ProcessedBusStop | null>(null);
  const databaseStatus = useStopsDatabase();

  useEffect(() => {
    if (databaseStatus.isLoaded && code) {
      const foundStop = getStopByCode(code);
      setStop(foundStop);
    } else {
      setStop(null);
    }
  }, [code, databaseStatus.isLoaded]);

  return stop;
}