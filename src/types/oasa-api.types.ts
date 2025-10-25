/**
 * TypeScript Type Definitions for OASA Telematics API
 * 
 * These types provide type safety and IntelliSense support when working
 * with the OASA Telematics API responses.
 */

// ============================================================================
// BASIC RESPONSE TYPES
// ============================================================================

/**
 * Stop arrival information
 */
export interface StopArrival {
  /** Route code identifier */
  route_code: string;
  /** Vehicle code identifier */
  veh_code: string;
  /** Minutes until arrival (as string) */
  btime2: string;
}

/**
 * Bus line information
 */
export interface BusLine {
  /** Unique line code used for database operations */
  LineCode: string;
  /** Line number as displayed to users */
  LineID: string;
  /** Line description in Greek */
  LineDescr: string;
  /** Line description in English */
  LineDescrEng: string;
}

/**
 * Bus stop information
 */
export interface BusStop {
  /** Unique stop code */
  StopCode: string;
  /** Stop ID (line identifier) */
  StopID?: string;
  /** Stop name in Greek */
  StopDescr: string;
  /** Stop name in English */
  StopDescrEng: string;
  /** Latitude coordinate (as string) */
  StopLat: string;
  /** Longitude coordinate (as string) */
  StopLng: string;
  /** Distance from query point (only in getClosestStops) */
  Distance?: string;
}

/**
 * Route information
 */
export interface BusRoute {
  /** Route code identifier */
  RouteCode: string;
  /** Route description in Greek */
  RouteDescr: string;
  /** Route description in English */
  RouteDescrEng: string;
  /** Associated line code */
  LineCode: string;
}

/**
 * Bus location information
 */
export interface BusLocation {
  /** Vehicle identifier */
  VehicleId: string;
  /** Current latitude */
  Lat: string;
  /** Current longitude */
  Lng: string;
  /** Speed in km/h */
  Speed: string;
  /** Direction in degrees */
  Direction: string;
  /** Last update timestamp */
  Timestamp: string;
}

/**
 * Master line information
 */
export interface MasterLine {
  /** Master line code */
  ml_code: string;
  /** Master line description in Greek */
  ml_descr: string;
  /** Master line description in English */
  ml_descr_eng: string;
  /** Master line ID (line number) */
  ml_id: string;
  /** Schedule code */
  sdc_code: string;
  /** Line code */
  line_code: string;
  /** Is complex line */
  is_complex: string;
}

/**
 * Enhanced line information with route details
 */
export interface EnhancedLineInfo {
  /** Starting point in Greek */
  afetiria: string;
  /** Starting point in English */
  afetiria_en: string;
  /** Line code */
  line_code: string;
  /** Line description in Greek */
  line_descr: string;
  /** Line description in English */
  line_descr_eng: string;
  /** Line ID */
  line_id: string;
  /** Line ID in Greek */
  line_id_gr: string;
  /** Schedule code */
  sdc_code: string;
  /** End point in Greek */
  terma: string;
  /** End point in English */
  terma_en: string;
}

/**
 * Schedule information
 */
export interface DailySchedule {
  /** Line code */
  LineCode: string;
  /** Start time */
  StartTime: string;
  /** End time */
  EndTime: string;
  /** Frequency in minutes */
  Frequency: string;
}

/**
 * Language information
 */
export interface Language {
  /** Language code */
  LangCode: string;
  /** Language name */
  LangName: string;
}

// ============================================================================
// PROCESSED/TRANSFORMED TYPES (for better UX)
// ============================================================================

/**
 * Processed stop arrival with parsed numeric values
 */
export interface ProcessedStopArrival {
  routeCode: string;
  destination: string;
  minutesUntilArrival?: number;
}

/**
 * Processed stop arrival with enhanced line information
 */
export interface ProcessedStopArrivalWithLine extends ProcessedStopArrival {
  lineName: string;
  lineDescription: string;
  route: string;
}

/**
 * Processed bus stop with parsed coordinates
 */
export interface ProcessedBusStop {
  code: string;
  name: string;
  nameEng: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  distance?: number;
}

/**
 * Processed bus line
 */
export interface ProcessedBusLine {
  code: string;
  id: string;
  name: string;
  nameEng: string;
}

/**
 * Processed bus location with numeric values
 */
export interface ProcessedBusLocation {
  vehicleId: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  speed: number;
  direction: number;
  lastUpdate: Date;
}

// ============================================================================
// API ENDPOINT PARAMETERS
// ============================================================================

/**
 * Parameters for getStopArrivals endpoint
 */
export interface GetStopArrivalsParams {
  stopCode: string;
}

/**
 * Parameters for getClosestStops endpoint
 */
export interface GetClosestStopsParams {
  latitude: number;
  longitude: number;
}

/**
 * Parameters for getBusLocation endpoint
 */
export interface GetBusLocationParams {
  routeCode: string;
}

/**
 * Parameters for webGetRoutes endpoint
 */
export interface GetRoutesParams {
  lineCode: string;
}

/**
 * Parameters for webGetStops endpoint
 */
export interface GetStopsParams {
  routeCode: string;
}

/**
 * Parameters for getDailySchedule endpoint
 */
export interface GetDailyScheduleParams {
  lineCode: string;
}

// ============================================================================
// API CLIENT TYPES
// ============================================================================

/**
 * Available API endpoints
 */
export type ApiEndpoint =
  | 'getStopArrivals'
  | 'getBusLocation'
  | 'getDailySchedule'
  | 'getClosestStops'
  | 'webGetLines'
  | 'webGetRoutes'
  | 'webGetStops'
  | 'webRouteDetails'
  | 'webRoutesForStop'
  | 'webGetLangs'
  | 'webGetMasterLines'
  | 'getMLName'
  | 'getLineName'
  | 'getRouteName'
  | 'getStopNameAndXY'
  | 'getSchedLines';

/**
 * API client configuration
 */
export interface ApiClientConfig {
  baseUrl?: string;
  timeout?: number;
  retries?: number;
  cacheTtl?: number;
}

/**
 * API response wrapper
 */
export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

/**
 * Cache entry structure
 */
export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

// ============================================================================
// UTILITY TYPES
// ============================================================================

/**
 * Coordinates interface
 */
export interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Time range interface
 */
export interface TimeRange {
  start: string;
  end: string;
}

/**
 * Generic API parameters
 */
export interface ApiParams {
  [key: string]: string | number | boolean;
}

// ============================================================================
// ERROR TYPES
// ============================================================================

/**
 * API error types
 */
export const ApiErrorType = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',
  PARSE_ERROR: 'PARSE_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  SERVER_ERROR: 'SERVER_ERROR',
  RATE_LIMIT: 'RATE_LIMIT',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR'
} as const;

export type ApiErrorType = typeof ApiErrorType[keyof typeof ApiErrorType];

/**
 * Structured API error
 */
export interface ApiError {
  type: ApiErrorType;
  message: string;
  status?: number;
  endpoint?: string;
  params?: ApiParams;
}

// ============================================================================
// REACT HOOK TYPES
// ============================================================================

/**
 * Hook options for useOASAApi
 */
export interface UseOASAApiOptions {
  enabled?: boolean;
  refetchInterval?: number;
  cacheTime?: number;
  onSuccess?: (data: any) => void;
  onError?: (error: ApiError) => void;
}

/**
 * Return type for useOASAApi hook
 */
export interface UseOASAApiReturn<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | null;
  refetch: () => Promise<void>;
}