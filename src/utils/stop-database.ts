/**
 * Stop Database - Collects and manages all bus stops for search functionality
 */

import { getAllLines, getRoutesForLine, getStopsForRoute } from './oasa-api-examples';
import type { ProcessedBusStop } from '../types/oasa-api.types';

export interface StopDatabase {
  stops: Map<string, ProcessedBusStop>;
  stopsByName: Map<string, ProcessedBusStop[]>;
  isLoaded: boolean;
  isLoading: boolean;
  lastUpdated: Date | null;
}

class StopDatabaseManager {
  private database: StopDatabase = {
    stops: new Map(),
    stopsByName: new Map(),
    isLoaded: false,
    isLoading: false,
    lastUpdated: null
  };

  private searchIndexes: {
    greek: Map<string, ProcessedBusStop[]>;
    english: Map<string, ProcessedBusStop[]>;
    normalized: Map<string, ProcessedBusStop[]>;
  } = {
    greek: new Map(),
    english: new Map(),
    normalized: new Map()
  };

  /**
   * Initialize and load all stops from all routes
   */
  async loadAllStops(): Promise<void> {
    if (this.database.isLoading || this.database.isLoaded) {
      return;
    }

    console.log('🚌 Starting to load all bus stops...');
    this.database.isLoading = true;

    try {
      // Step 1: Get all lines
      const lines = await getAllLines();
      console.log(`📋 Found ${lines.length} bus lines`);

      let totalStops = 0;
      let processedRoutes = 0;

      // Step 2: For each line, get routes and then stops
      for (const line of lines) {
        try {
          const routes = await getRoutesForLine(line.code);
          
          for (const route of routes) {
            try {
              const stops = await getStopsForRoute(route.RouteCode);
              
              // Add stops to database
              stops.forEach(stop => {
                if (!this.database.stops.has(stop.code)) {
                  this.database.stops.set(stop.code, stop);
                  this.addToSearchIndexes(stop);
                  totalStops++;
                }
              });

              processedRoutes++;
              
              // Log progress every 50 routes
              if (processedRoutes % 50 === 0) {
                console.log(`📊 Processed ${processedRoutes} routes, found ${totalStops} unique stops`);
              }

              // Small delay to avoid overwhelming the API
              await this.delay(100);
              
            } catch (error) {
              console.warn(`⚠️ Failed to load stops for route ${route.RouteCode}:`, error);
            }
          }
        } catch (error) {
          console.warn(`⚠️ Failed to load routes for line ${line.code}:`, error);
        }
      }

      this.database.isLoaded = true;
      this.database.lastUpdated = new Date();
      
      console.log(`✅ Successfully loaded ${totalStops} unique bus stops from ${processedRoutes} routes`);
      
    } catch (error) {
      console.error('❌ Failed to load stops database:', error);
      throw error;
    } finally {
      this.database.isLoading = false;
    }
  }

  /**
   * Add stop to search indexes for fast lookup
   */
  private addToSearchIndexes(stop: ProcessedBusStop): void {
    const greekName = stop.name.toLowerCase();
    const englishName = stop.nameEng.toLowerCase();
    const normalizedGreek = this.normalizeGreekText(greekName);
    const normalizedEnglish = this.normalizeText(englishName);

    // Add to Greek index
    this.addToIndex(this.searchIndexes.greek, greekName, stop);
    
    // Add to English index  
    this.addToIndex(this.searchIndexes.english, englishName, stop);
    
    // Add to normalized index (for fuzzy search)
    this.addToIndex(this.searchIndexes.normalized, normalizedGreek, stop);
    this.addToIndex(this.searchIndexes.normalized, normalizedEnglish, stop);

    // Also add words individually for partial matching
    greekName.split(' ').forEach(word => {
      if (word.length > 2) {
        this.addToIndex(this.searchIndexes.greek, word, stop);
        this.addToIndex(this.searchIndexes.normalized, this.normalizeGreekText(word), stop);
      }
    });

    englishName.split(' ').forEach(word => {
      if (word.length > 2) {
        this.addToIndex(this.searchIndexes.english, word, stop);
        this.addToIndex(this.searchIndexes.normalized, this.normalizeText(word), stop);
      }
    });
  }

  /**
   * Add stop to specific index
   */
  private addToIndex(index: Map<string, ProcessedBusStop[]>, key: string, stop: ProcessedBusStop): void {
    if (!index.has(key)) {
      index.set(key, []);
    }
    const stops = index.get(key)!;
    if (!stops.find(s => s.code === stop.code)) {
      stops.push(stop);
    }
  }

  /**
   * Normalize Greek text for better search
   */
  private normalizeGreekText(text: string): string {
    return text
      .toLowerCase()
      .replace(/ά/g, 'α')
      .replace(/έ/g, 'ε')
      .replace(/ή/g, 'η')
      .replace(/ί/g, 'ι')
      .replace(/ό/g, 'ο')
      .replace(/ύ/g, 'υ')
      .replace(/ώ/g, 'ω')
      .replace(/ΐ/g, 'ι')
      .replace(/ΰ/g, 'υ')
      .replace(/[^\u0370-\u03FF\u1F00-\u1FFF a-z0-9]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Normalize English text
   */
  private normalizeText(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Search stops by name
   */
  searchStops(query: string, maxResults: number = 20): ProcessedBusStop[] {
    if (!this.database.isLoaded || !query.trim()) {
      return [];
    }

    const normalizedQuery = query.toLowerCase().trim();
    const results = new Map<string, { stop: ProcessedBusStop; score: number }>();

    // Search in different indexes with different scores
    this.searchInIndex(this.searchIndexes.greek, normalizedQuery, results, 100);
    this.searchInIndex(this.searchIndexes.english, normalizedQuery, results, 90);
    this.searchInIndex(this.searchIndexes.normalized, this.normalizeGreekText(normalizedQuery), results, 80);
    this.searchInIndex(this.searchIndexes.normalized, this.normalizeText(normalizedQuery), results, 70);

    // Partial matching
    const queryWords = normalizedQuery.split(' ').filter(word => word.length > 1);
    queryWords.forEach(word => {
      this.searchInIndex(this.searchIndexes.greek, word, results, 60);
      this.searchInIndex(this.searchIndexes.english, word, results, 50);
      this.searchInIndex(this.searchIndexes.normalized, this.normalizeGreekText(word), results, 40);
    });

    // Convert to array and sort by score
    const sortedResults = Array.from(results.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, maxResults)
      .map(item => item.stop);

    return sortedResults;
  }

  /**
   * Search in specific index
   */
  private searchInIndex(
    index: Map<string, ProcessedBusStop[]>, 
    query: string, 
    results: Map<string, { stop: ProcessedBusStop; score: number }>,
    baseScore: number
  ): void {
    // Exact match
    if (index.has(query)) {
      index.get(query)!.forEach(stop => {
        const existing = results.get(stop.code);
        const score = baseScore + 20; // Bonus for exact match
        if (!existing || existing.score < score) {
          results.set(stop.code, { stop, score });
        }
      });
    }

    // Partial matches (starts with)
    Array.from(index.keys()).forEach(key => {
      if (key.startsWith(query) && key !== query) {
        index.get(key)!.forEach(stop => {
          const existing = results.get(stop.code);
          const score = baseScore + 10; // Bonus for starts with
          if (!existing || existing.score < score) {
            results.set(stop.code, { stop, score });
          }
        });
      }
    });

    // Contains matches
    Array.from(index.keys()).forEach(key => {
      if (key.includes(query) && !key.startsWith(query)) {
        index.get(key)!.forEach(stop => {
          const existing = results.get(stop.code);
          const score = baseScore;
          if (!existing || existing.score < score) {
            results.set(stop.code, { stop, score });
          }
        });
      }
    });
  }

  /**
   * Get stop by code
   */
  getStopByCode(code: string): ProcessedBusStop | null {
    return this.database.stops.get(code) || null;
  }

  /**
   * Get database status
   */
  getStatus(): { isLoaded: boolean; isLoading: boolean; totalStops: number; lastUpdated: Date | null } {
    return {
      isLoaded: this.database.isLoaded,
      isLoading: this.database.isLoading,
      totalStops: this.database.stops.size,
      lastUpdated: this.database.lastUpdated
    };
  }

  /**
   * Get all stops
   */
  getAllStops(): ProcessedBusStop[] {
    return Array.from(this.database.stops.values());
  }

  /**
   * Simple delay utility
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Clear database
   */
  clear(): void {
    this.database.stops.clear();
    this.database.stopsByName.clear();
    this.searchIndexes.greek.clear();
    this.searchIndexes.english.clear();
    this.searchIndexes.normalized.clear();
    this.database.isLoaded = false;
    this.database.isLoading = false;
    this.database.lastUpdated = null;
  }
}

// Export singleton instance
export const stopDatabase = new StopDatabaseManager();

// Export convenience functions
export const loadStopsDatabase = () => stopDatabase.loadAllStops();
export const searchStopsByName = (query: string, maxResults?: number) => stopDatabase.searchStops(query, maxResults);
export const getStopByCode = (code: string) => stopDatabase.getStopByCode(code);
export const getStopsDatabaseStatus = () => stopDatabase.getStatus();