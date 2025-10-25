/**
 * OASA Telematics API Client
 * 
 * A modern, type-safe API client for the OASA Telematics API with features like:
 * - Automatic retry logic
 * - Response caching
 * - Rate limiting
 * - Error handling
 * - TypeScript support
 */

import type {
  ApiEndpoint,
  ApiParams,
  ApiError,
  CacheEntry,
  ApiClientConfig,
  StopArrival,
  BusLine,
  BusStop,
  BusRoute,
  BusLocation,
  DailySchedule,
  Language,
  MasterLine
} from '../types/oasa-api.types';

// ============================================================================
// API CLIENT CLASS
// ============================================================================

export class OASAApiClient {
  private baseUrl: string;
  private timeout: number;
  private retries: number;
  private cacheTtl: number;
  private cache = new Map<string, CacheEntry<any>>();
  private requestQueue: Array<() => Promise<void>> = [];
  private isProcessingQueue = false;
  private lastRequestTime = 0;
  private minRequestInterval = 500; // Minimum 500ms between requests

  constructor(config: ApiClientConfig = {}) {
    this.baseUrl = config.baseUrl || '/oasa/api/';
    this.timeout = config.timeout || 10000;
    this.retries = config.retries || 3;
    this.cacheTtl = config.cacheTtl || 30000; // 30 seconds default cache
  }

  /**
   * Make a request to the OASA API with queue management
   */
  private async makeRequest<T>(
    endpoint: ApiEndpoint,
    params: ApiParams = {},
    useCache = true
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      this.requestQueue.push(async () => {
        try {
          const result = await this.executeRequest<T>(endpoint, params, useCache);
          resolve(result);
        } catch (error) {
          reject(error);
        }
      });

      this.processQueue();
    });
  }

  /**
   * Process the request queue with rate limiting
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessingQueue || this.requestQueue.length === 0) return;

    this.isProcessingQueue = true;

    while (this.requestQueue.length > 0) {
      const timeSinceLastRequest = Date.now() - this.lastRequestTime;
      
      if (timeSinceLastRequest < this.minRequestInterval) {
        await this.sleep(this.minRequestInterval - timeSinceLastRequest);
      }

      const request = this.requestQueue.shift();
      if (request) {
        await request();
        this.lastRequestTime = Date.now();
      }
    }

    this.isProcessingQueue = false;
  }

  /**
   * Execute the actual API request
   */
  private async executeRequest<T>(
    endpoint: ApiEndpoint,
    params: ApiParams = {},
    useCache = true
  ): Promise<T> {
    const cacheKey = this.getCacheKey(endpoint, params);

    // Check cache first
    if (useCache && this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey)!;
      if (Date.now() - cached.timestamp < cached.ttl) {
        return cached.data;
      }
      this.cache.delete(cacheKey);
    }

    let lastError: ApiError | null = null;

    // Retry logic
    for (let attempt = 1; attempt <= this.retries; attempt++) {
      try {
        const data = await this.fetchWithTimeout<T>(endpoint, params);
        
        // Cache successful response
        if (useCache) {
          this.cache.set(cacheKey, {
            data,
            timestamp: Date.now(),
            ttl: this.cacheTtl
          });
        }

        return data;
      } catch (error) {
        lastError = this.handleError(error, endpoint, params);
        
        if (attempt === this.retries) break;
        
        // Exponential backoff for retries
        await this.sleep(Math.pow(2, attempt) * 1000);
      }
    }

    throw lastError;
  }

  /**
   * Fetch with timeout
   */
  private async fetchWithTimeout<T>(
    endpoint: ApiEndpoint,
    params: ApiParams
  ): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const paramString = Object.entries(params)
        .map(([, value], index) => `p${index + 1}=${encodeURIComponent(value)}`)
        .join('&');
      
      const url = `${this.baseUrl}?act=${endpoint}${paramString ? '&' + paramString : ''}`;
      
      const response = await fetch(url, {
        signal: controller.signal,
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Handle and categorize errors
   */
  private handleError(
    error: any,
    endpoint: ApiEndpoint,
    params: ApiParams
  ): ApiError {
    if (error.name === 'AbortError') {
      return {
        type: this.ApiErrorType.TIMEOUT_ERROR,
        message: 'Request timed out',
        endpoint,
        params
      };
    }

    if (error.message?.includes('fetch')) {
      return {
        type: this.ApiErrorType.NETWORK_ERROR,
        message: 'Network error occurred',
        endpoint,
        params
      };
    }

    if (error.message?.includes('JSON')) {
      return {
        type: this.ApiErrorType.PARSE_ERROR,
        message: 'Failed to parse response',
        endpoint,
        params
      };
    }

    if (error.message?.includes('404')) {
      return {
        type: this.ApiErrorType.NOT_FOUND,
        message: 'Endpoint not found',
        endpoint,
        params
      };
    }

    if (error.message?.includes('5')) {
      return {
        type: this.ApiErrorType.SERVER_ERROR,
        message: 'Server error',
        endpoint,
        params
      };
    }

    return {
      type: this.ApiErrorType.UNKNOWN_ERROR,
      message: error.message || 'Unknown error occurred',
      endpoint,
      params
    };
  }

  /**
   * Generate cache key
   */
  private getCacheKey(endpoint: ApiEndpoint, params: ApiParams): string {
    return `${endpoint}_${JSON.stringify(params)}`;
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Expose error types for external use
  private ApiErrorType = {
    NETWORK_ERROR: 'NETWORK_ERROR',
    TIMEOUT_ERROR: 'TIMEOUT_ERROR',
    PARSE_ERROR: 'PARSE_ERROR',
    NOT_FOUND: 'NOT_FOUND',
    SERVER_ERROR: 'SERVER_ERROR',
    RATE_LIMIT: 'RATE_LIMIT',
    UNKNOWN_ERROR: 'UNKNOWN_ERROR'
  } as const;

  /**
   * Public method to make requests (used by hooks)
   */
  async request<T>(endpoint: ApiEndpoint, params: ApiParams = {}): Promise<T> {
    return this.makeRequest<T>(endpoint, params);
  }

  // ============================================================================
  // PUBLIC API METHODS
  // ============================================================================

  /**
   * Get stop arrivals
   */
  async getStopArrivals(stopCode: string): Promise<StopArrival[]> {
    return this.makeRequest<StopArrival[]>('getStopArrivals', { stopCode });
  }

  /**
   * Get all bus lines
   */
  async getLines(): Promise<BusLine[]> {
    return this.makeRequest<BusLine[]>('webGetLines');
  }

  /**
   * Get routes for a line
   */
  async getRoutes(lineCode: string): Promise<BusRoute[]> {
    return this.makeRequest<BusRoute[]>('webGetRoutes', { lineCode });
  }

  /**
   * Get stops for a route
   */
  async getStops(routeCode: string): Promise<BusStop[]> {
    return this.makeRequest<BusStop[]>('webGetStops', { routeCode });
  }

  /**
   * Get closest stops to coordinates
   */
  async getClosestStops(latitude: number, longitude: number): Promise<BusStop[]> {
    return this.makeRequest<BusStop[]>('getClosestStops', { latitude, longitude });
  }

  /**
   * Get bus locations for a route
   */
  async getBusLocation(routeCode: string): Promise<BusLocation[]> {
    return this.makeRequest<BusLocation[]>('getBusLocation', { routeCode });
  }

  /**
   * Get daily schedule for a line
   */
  async getDailySchedule(lineCode: string): Promise<DailySchedule[]> {
    return this.makeRequest<DailySchedule[]>('getDailySchedule', { lineCode });
  }

  /**
   * Get stop name and coordinates
   */
  async getStopDetails(stopCode: string): Promise<BusStop[]> {
    return this.makeRequest<BusStop[]>('getStopNameAndXY', { stopCode });
  }

  /**
   * Get available languages
   */
  async getLanguages(): Promise<Language[]> {
    return this.makeRequest<Language[]>('webGetLangs');
  }

  /**
   * Get master lines
   */
  async getMasterLines(): Promise<MasterLine[]> {
    return this.makeRequest<MasterLine[]>('webGetMasterLines');
  }

  /**
   * Clear cache manually
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

// Export a default instance for convenience
export const oasaApi = new OASAApiClient();

// ============================================================================
// REACT HOOKS
// ============================================================================

/**
 * React hook for using OASA API with automatic loading states
 */
export function useOASAApi<T>(
  endpoint: ApiEndpoint | null,
  params: ApiParams = {},
  options: {
    enabled?: boolean;
    refetchInterval?: number;
    onSuccess?: (data: T) => void;
    onError?: (error: ApiError) => void;
  } = {}
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const fetchData = useCallback(async () => {
    if (!endpoint || options.enabled === false) return;

    setLoading(true);
    setError(null);

    try {
      const result = await oasaApi.request<T>(endpoint, params);
      setData(result);
      options.onSuccess?.(result);
    } catch (err) {
      const apiError = err as ApiError;
      setError(apiError);
      options.onError?.(apiError);
    } finally {
      setLoading(false);
    }
  }, [endpoint, JSON.stringify(params), options.enabled]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Set up refetch interval if specified
  useEffect(() => {
    if (!options.refetchInterval || !endpoint) return;

    const interval = setInterval(fetchData, options.refetchInterval);
    return () => clearInterval(interval);
  }, [fetchData, options.refetchInterval]);

  return {
    data,
    loading,
    error,
    refetch: fetchData
  };
}

// ============================================================================
// SPECIALIZED HOOKS
// ============================================================================

/**
 * Hook for getting stop arrivals with auto-refresh
 */
export function useStopArrivals(stopCode: string, refreshInterval = 30000) {
  return useOASAApi<StopArrival[]>(
    stopCode ? 'getStopArrivals' : null,
    { stopCode },
    { refetchInterval: refreshInterval }
  );
}

/**
 * Hook for getting nearby stops based on geolocation
 */
export function useNearbyStops(coordinates?: { lat: number; lng: number }) {
  return useOASAApi<BusStop[]>(
    coordinates ? 'getClosestStops' : null,
    coordinates ? { latitude: coordinates.lat, longitude: coordinates.lng } : {}
  );
}

/**
 * Hook for getting all lines (cached heavily since they don't change often)
 */
export function useLines() {
  return useOASAApi<BusLine[]>('webGetLines');
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Validate stop code format
 */
export function isValidStopCode(stopCode: string): boolean {
  return /^\d{6}$/.test(stopCode);
}

/**
 * Validate coordinates
 */
export function isValidCoordinates(lat: number, lng: number): boolean {
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

/**
 * Format API error for display
 */
export function formatApiError(error: ApiError): string {
  switch (error.type) {
    case 'NETWORK_ERROR':
      return 'Πρόβλημα σύνδεσης. Ελέγξτε το internet σας.';
    case 'TIMEOUT_ERROR':
      return 'Η αίτηση έληξε. Προσπαθήστε ξανά.';
    case 'PARSE_ERROR':
      return 'Σφάλμα στην απόκριση του server.';
    case 'NOT_FOUND':
      return 'Τα δεδομένα δεν βρέθηκαν.';
    case 'SERVER_ERROR':
      return 'Πρόβλημα στον server. Προσπαθήστε αργότερα.';
    default:
      return 'Άγνωστο σφάλμα. Προσπαθήστε ξανά.';
  }
}

// Import useState, useEffect, useCallback for the hooks
import { useState, useEffect, useCallback } from 'react';