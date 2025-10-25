/**
 * OASA Telematics API - Main Entry Point
 * 
 * Easy-to-use exports for working with the OASA API
 */

// Main API client
export { OASAApiClient, oasaApi } from './utils/oasa-api-client';

// React hooks
export {
  useOASAApi,
  useStopArrivals,
  useNearbyStops,
  useLines
} from './utils/oasa-api-client';

// Utility functions
export {
  getStopArrivals,
  getNearestStops,
  getStopDetails,
  getAllLines,
  getRoutesForLine,
  getStopsForRoute,
  getStopInfo,
  findBestNearbyStops,
  searchLines,
  getCompleteRouteInfo,
  calculateDistance,
  formatArrivalTime,
  isInAthensArea
} from './utils/oasa-api-examples';

export {
  isValidStopCode,
  isValidCoordinates,
  formatApiError
} from './utils/oasa-api-client';

// Type definitions
export type * from './types/oasa-api.types';

// Re-export commonly used types
export type {
  StopArrival,
  BusLine,
  BusStop,
  BusRoute,
  ProcessedStopArrival,
  ProcessedBusStop,
  ProcessedBusLine,
  ApiError
} from './types/oasa-api.types';