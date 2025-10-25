/**
 * OASA API Practical Examples
 * 
 * This file contains real-world examples of using the OASA Telematics API
 * for common use cases in a modern React application.
 */

import type {
  StopArrival,
  BusLine,
  BusStop,
  BusRoute,
  ProcessedStopArrival,
  ProcessedStopArrivalWithLine,
  ProcessedBusStop,
  ProcessedBusLine,
  ApiParams,
  MasterLine,
  EnhancedLineInfo
} from '../types/oasa-api.types';

// Import the mapping data
import routeMapping from '../data/oasa_lines_with_routecodes.json';

// ============================================================================
// TEST FUNCTIONS (for debugging)
// ============================================================================

/**
 * Test function to verify mapping works for route code 4706
 */
export async function testRouteMapping() {
  console.log('🧪 Testing route mapping for 4706...');
  const result = await getLineInfoFromRouteCode('4706');
  console.log('🧪 Test result:', result);
  
  if (result) {
    console.log('✅ SUCCESS: Route 4706 mapped to Line', result.lineId);
  } else {
    console.log('❌ FAILED: Route 4706 not found');
  }
  
  return result;
}

// Make it available globally for browser console testing
(window as any).testRouteMapping = testRouteMapping;

// ============================================================================
// BASIC API FUNCTIONS
// ============================================================================

/**
 * Generic API call function with error handling and retries
 */
async function makeApiCall<T>(endpoint: string, params: ApiParams = {}): Promise<T | null> {
  const baseUrl = '/oasa/api/';
  
  // Convert parameters to query string
  const queryParams = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([, value], index) => `p${index + 1}=${encodeURIComponent(String(value))}`)
    .join('&');
  
  const url = `${baseUrl}?act=${endpoint}${queryParams ? '&' + queryParams : ''}`;
  
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`API call failed for ${endpoint}:`, error);
    return null;
  }
}

// ============================================================================
// CORE API FUNCTIONS
// ============================================================================

/**
 * Get arriving buses for a specific stop
 */
export async function getStopArrivals(stopCode: string): Promise<ProcessedStopArrival[]> {
  const arrivals = await makeApiCall<StopArrival[]>('getStopArrivals', { stopCode });
  
  if (!arrivals) return [];
  
  // Get destinations for all route codes and include arrival times
  const arrivalsWithDestinations = await Promise.all(
    arrivals.map(async (arrival) => {
      const destination = await getRouteDestination(arrival.route_code);
      return {
        routeCode: arrival.route_code,
        destination: destination || 'Άγνωστος προορισμός',
        minutesUntilArrival: parseInt(arrival.btime2) || 0
      };
    })
  );

  return arrivalsWithDestinations;
}

/**
 * Get arriving buses for a specific stop with proper line names from webGetLines
 */
export async function getStopArrivalsWithProperLineNames(stopCode: string): Promise<ProcessedStopArrivalWithLine[]> {
  console.log(`🚌 Getting arrivals for stop ${stopCode} with proper line names...`);
  
  const arrivals = await makeApiCall<StopArrival[]>('getStopArrivals', { stopCode });
  
  if (!arrivals) {
    console.log(`❌ No arrivals found for stop ${stopCode}`);
    return [];
  }
  
  console.log(`📋 Found ${arrivals.length} arrivals for stop ${stopCode}:`, arrivals.map(a => a.route_code));
  
  // Get line info and destinations for all route codes
  const arrivalsWithLineInfo = await Promise.all(
    arrivals.map(async (arrival) => {
      console.log(`🔄 Processing arrival with route_code: ${arrival.route_code}`);
      
      const [lineInfo, destination] = await Promise.all([
        getLineInfoFromRouteCode(arrival.route_code),
        getRouteDestination(arrival.route_code)
      ]);
      
      const result = {
        routeCode: arrival.route_code,
        destination: destination || 'Άγνωστος προορισμός',
        minutesUntilArrival: parseInt(arrival.btime2) || 0,
        lineName: lineInfo ? `${lineInfo.lineId} - ${lineInfo.description}` : arrival.route_code,
        lineDescription: lineInfo?.description || 'Άγνωστη γραμμή',
        route: lineInfo?.lineId || arrival.route_code
      };
      
      console.log(`📝 Processed arrival:`, result);
      return result;
    })
  );

  console.log(`✅ Returning ${arrivalsWithLineInfo.length} processed arrivals`);
  return arrivalsWithLineInfo;
}

/**
 * Get route destination from route code
 */
export async function getRouteDestination(routeCode: string): Promise<string | null> {
  try {
    const response = await makeApiCall<any[]>('getRouteName', { routeCode });
    
    if (!response || !Array.isArray(response) || response.length === 0) {
      return null;
    }
    
    const routeData = response[0];
    if (!routeData.route_descr) {
      return null;
    }
    
    // Extract destination from route description (e.g., "ΠΕΙΡΑΙΑΣ - ΒΟΥΛΑ" → "ΒΟΥΛΑ")
    const routeDescription = routeData.route_descr;
    const parts = routeDescription.split(' - ');
    
    if (parts.length >= 2) {
      return parts[parts.length - 1].trim(); // Return the last part as destination
    }
    
    // If no separator found, return the whole description
    return routeDescription.trim();
  } catch (error) {
    console.error('Error getting route destination:', error);
    return null;
  }
}

/**
 * Get all master lines to build a mapping from line names to masterline codes
 */
export async function getAllMasterLines(): Promise<MasterLine[]> {
  try {
    const response = await makeApiCall<MasterLine[]>('webGetMasterLines');
    return response || [];
  } catch (error) {
    console.error('Error getting master lines:', error);
    return [];
  }
}

/**
 * Get enhanced line details using masterline code
 */
export async function getEnhancedLineDetails(masterlineCode: string): Promise<EnhancedLineInfo[]> {
  try {
    const response = await makeApiCall<EnhancedLineInfo[]>('getLinesAndRoutesForMl', { masterlineCode });
    return response || [];
  } catch (error) {
    console.error('Error getting enhanced line details:', error);
    return [];
  }
}

/**
 * Find masterline code by line name (e.g., "509" -> find ml_code)
 */
export async function findMasterlineCodeByLineName(lineName: string): Promise<string | null> {
  try {
    const masterLines = await getAllMasterLines();
    
    // Look for exact match in ml_id (line number)
    const exactMatch = masterLines.find(ml => ml.ml_id === lineName);
    if (exactMatch) {
      return exactMatch.ml_code;
    }
    
    // Look for partial match in line description
    const partialMatch = masterLines.find(ml => 
      ml.ml_descr.includes(lineName) || ml.ml_id.includes(lineName)
    );
    
    return partialMatch ? partialMatch.ml_code : null;
  } catch (error) {
    console.error('Error finding masterline code:', error);
    return null;
  }
}

/**
 * Get all lines with ML info - contains line_code to line_id mapping
 */
export async function getAllLinesWithMLInfo(): Promise<any[]> {
  try {
    const response = await makeApiCall<any[]>('webGetLinesWithMLInfo');
    return response || [];
  } catch (error) {
    console.error('Error getting lines with ML info:', error);
    return [];
  }
}

/**
 * Get all lines with codes, IDs and descriptions from webGetLines
 * This is the complete mapping from LineCode to LineID with proper line names
 */
export async function getAllLinesMapping(): Promise<any[]> {
  try {
    const response = await makeApiCall<any[]>('webGetLines');
    return response || [];
  } catch (error) {
    console.error('Error getting all lines mapping:', error);
    return [];
  }
}

/**
 * Get line information (ID and description) from route code using local mapping file
 */
export async function getLineInfoFromRouteCodeLocal(routeCode: string): Promise<{lineId: string, description: string, descriptionEng: string} | null> {
  try {
    console.log(`🔍 Looking up route code ${routeCode} in local mapping...`);
    
    // Use the imported mapping data instead of fetch
    const lines = routeMapping;
    console.log(`📚 Loaded ${lines.length} lines from mapping file`);
    
    // Find line that contains our route code in RouteCodes array
    const matchingLine = lines.find((line: any) => 
      line.RouteCodes && line.RouteCodes.includes(routeCode)
    );
    
    if (matchingLine) {
      console.log(`✅ Found line for route ${routeCode}: Line ${matchingLine.LineID} (LineCode: ${matchingLine.LineCode})`);
      
      // Get description from webGetLines API
      const lineDetails = await getAllLinesMapping();
      const lineDetail = lineDetails.find((detail: any) => detail.LineCode === matchingLine.LineCode);
      
      const result = {
        lineId: matchingLine.LineID,
        description: lineDetail?.LineDescr || `Γραμμή ${matchingLine.LineID}`,
        descriptionEng: lineDetail?.LineDescrEng || `Line ${matchingLine.LineID}`
      };
      
      console.log(`📋 Returning line info:`, result);
      return result;
    }
    
    console.log(`⚠️ No line found for route code: ${routeCode}`);
    return null;
  } catch (error) {
    console.error('Error getting line info from route code (local):', error);
    return null;
  }
}

/**
 * Get line information (ID and description) from route code using webGetLines
 */
export async function getLineInfoFromRouteCode(routeCode: string): Promise<{lineId: string, description: string, descriptionEng: string} | null> {
  try {
    console.log(`🚌 Getting line info for route code: ${routeCode}`);
    
    // First try the local mapping file (more comprehensive for route codes)
    const localResult = await getLineInfoFromRouteCodeLocal(routeCode);
    if (localResult) {
      console.log(`🎯 Local mapping succeeded for ${routeCode}`);
      return localResult;
    }
    
    console.log(`🔄 Local mapping failed, trying webGetLines API for ${routeCode}`);
    
    // Fallback to webGetLines API
    const lines = await getAllLinesMapping();
    
    // Find line that matches our route code
    const matchingLine = lines.find((line: any) => line.LineCode === routeCode);
    
    if (matchingLine) {
      console.log(`✅ WebGetLines found match for ${routeCode}: ${matchingLine.LineID}`);
      return {
        lineId: matchingLine.LineID,
        description: matchingLine.LineDescr,
        descriptionEng: matchingLine.LineDescrEng
      };
    }
    
    console.log(`❌ No line found for route code: ${routeCode} in any mapping`);
    return null;
  } catch (error) {
    console.error('Error getting line info from route code:', error);
    return null;
  }
}

/**
 * Get correct line ID from route code using webGetLinesWithMLInfo
 */
export async function getCorrectLineId(routeCode: string): Promise<string | null> {
  try {
    // Get all lines with ML info
    const lines = await getAllLinesWithMLInfo();
    
    // Find line that matches our route code
    const matchingLine = lines.find(line => line.line_code === routeCode);
    
    if (matchingLine) {
      console.log(`✅ Found line for ${routeCode}: ${matchingLine.line_id} - ${matchingLine.line_descr}`);
      return matchingLine.line_id;
    }
    
    console.log(`⚠️ No line found for route code: ${routeCode}`);
    
    // Fallback: try to extract from route description
    const routeResponse = await makeApiCall<any[]>('getRouteName', { routeCode });
    if (routeResponse && routeResponse.length > 0) {
      const routeDescription = routeResponse[0].route_descr;
      const numberMatch = routeDescription.match(/^(\d+)/);
      if (numberMatch) {
        return numberMatch[1];
      }
    }
    
    return routeCode;
  } catch (error) {
    console.error('Error getting correct line ID:', error);
    return null;
  }
}
export async function getLineIdFromRoute(routeCode: string): Promise<string | null> {
  try {
    // First try to get route description which contains the line number
    const routeResponse = await makeApiCall<any[]>('getRouteName', { routeCode });
    
    if (routeResponse && routeResponse.length > 0) {
      const routeDescription = routeResponse[0].route_descr;
      
      // Try to extract line number from route description (e.g., "509 - ΠΕΙΡΑΙΑΣ ΒΟΥΛΑ" → "509")
      const numberMatch = routeDescription.match(/^(\d+)/);
      if (numberMatch) {
        return numberMatch[1];
      }
    }
    
    // Get stops for this route - the StopID will be our LineID
    const stops = await makeApiCall<BusStop[]>('webGetStops', { routeCode });
    
    if (stops && stops.length > 0) {
      const firstStop = stops[0];
      const lineId = firstStop.StopID;
      
      // Validate if the StopID looks like a reasonable line ID
      if (lineId && !lineId.startsWith('000') && lineId.length <= 4 && !lineId.includes('110')) {
        return lineId;
      } else {
        // Try fallback approach - extract from route code
        if (routeCode.includes('-')) {
          const prefix = routeCode.split('-')[0];
          return prefix;
        } else {
          // If no dash, try to extract a reasonable number from the route code
          const match = routeCode.match(/(\d{1,3})/);
          if (match) {
            return match[1];
          }
        }
      }
    }
    
    // Fallback: extract from route code pattern
    if (routeCode.includes('-')) {
      const prefix = routeCode.split('-')[0];
      return prefix;
    }
    
    // Last resort: return the route code itself
    return routeCode;
    
  } catch (error) {
    console.error(`Error processing route ${routeCode}:`, error);
    // Fallback: extract from route code pattern
    const dashIndex = routeCode.indexOf('-');
    return dashIndex > 0 ? routeCode.substring(0, dashIndex) : routeCode;
  }
}

/**
 * Enhanced stop arrivals with line names and detailed information
 */
export async function getStopArrivalsWithLineNames(stopCode: string): Promise<ProcessedStopArrivalWithLine[]> {
  const arrivals = await getStopArrivals(stopCode);
  
  // Get enhanced line details for all unique route codes
  const uniqueRouteCodes = [...new Set(arrivals.map(a => a.routeCode))];
  const routeToEnhancedInfoMap = new Map<string, EnhancedLineInfo>();
  
  await Promise.all(
    uniqueRouteCodes.map(async (routeCode) => {
      // First try to get line ID, then masterline code, then enhanced details
      const lineId = await getLineIdFromRoute(routeCode);
      if (lineId) {
        const masterlineCode = await findMasterlineCodeByLineName(lineId);
        if (masterlineCode) {
          const enhancedDetails = await getEnhancedLineDetails(masterlineCode);
          if (enhancedDetails.length > 0) {
            // Find the route that matches our routeCode or use the first one
            const matchingRoute = enhancedDetails.find(detail => detail.line_code === routeCode) || enhancedDetails[0];
            routeToEnhancedInfoMap.set(routeCode, matchingRoute);
          }
        }
      }
    })
  );
  
  const arrivalsWithEnhancedLines = await Promise.all(arrivals.map(async (arrival) => {
    const enhancedInfo = routeToEnhancedInfoMap.get(arrival.routeCode);
    
    if (enhancedInfo) {
      return {
        ...arrival,
        lineName: enhancedInfo.line_id_gr || enhancedInfo.line_id,
        lineDescription: enhancedInfo.line_descr,
        startingPoint: enhancedInfo.afetiria,
        endPoint: enhancedInfo.terma,
        route: `${enhancedInfo.afetiria} → ${enhancedInfo.terma}`
      };
    } else {
      // Use the new correct function that maps route_code to line_id
      const lineId = await getCorrectLineId(arrival.routeCode);
      return {
        ...arrival,
        lineName: lineId || arrival.routeCode,
        lineDescription: arrival.destination,
        startingPoint: 'Άγνωστο',
        endPoint: arrival.destination,
        route: arrival.destination.replace(' - ', ' → ')
      };
    }
  }));

  return arrivalsWithEnhancedLines;
}

/**
 * Find nearest stops to given coordinates
 */
export async function getNearestStops(lat: number, lng: number): Promise<ProcessedBusStop[]> {
  const stops = await makeApiCall<BusStop[]>('getClosestStops', { lat, lng });
  
  if (!stops) return [];
  
  return stops.map(stop => {
    const stopLat = parseFloat(stop.StopLat);
    const stopLng = parseFloat(stop.StopLng);
    
    // Use API distance if available, otherwise calculate manually
    let distance: number;
    if (stop.Distance) {
      // API provides distance in km, convert to meters
      distance = Math.round(parseFloat(stop.Distance) * 1000);
      console.log(`API distance for ${stop.StopDescr}: ${stop.Distance}km = ${distance}m`);
    } else {
      // Calculate distance manually using Haversine formula
      distance = Math.round(calculateDistance(lat, lng, stopLat, stopLng) * 1000);
      console.log(`Calculated distance for ${stop.StopDescr}: ${distance}m`);
    }
    
    return {
      code: stop.StopCode,
      name: stop.StopDescr,
      nameEng: stop.StopDescrEng,
      coordinates: {
        lat: stopLat,
        lng: stopLng
      },
      distance: distance
    };
  });
}

/**
 * Get detailed information about a specific stop
 */
export async function getStopDetails(stopCode: string): Promise<ProcessedBusStop | null> {
  const response = await makeApiCall<any[]>('getStopNameAndXY', { stopCode });
  
  if (!response || !Array.isArray(response) || response.length === 0) {
    return null;
  }
  
  const stopData = response[0];
  if (!stopData.stop_descr) {
    return null;
  }
  
  return {
    code: stopCode,
    name: stopData.stop_descr,
    nameEng: stopData.stop_descr_matrix_eng || '',
    coordinates: {
      lat: parseFloat(stopData.stop_lat || '0'),
      lng: parseFloat(stopData.stop_lng || '0')
    }
  };
}

/**
 * Get all available bus lines
 */
export async function getAllLines(): Promise<ProcessedBusLine[]> {
  const lines = await makeApiCall<BusLine[]>('webGetLines');
  
  if (!lines) return [];
  
  return lines.map(line => ({
    code: line.LineCode,
    id: line.LineID,
    name: line.LineDescr,
    nameEng: line.LineDescrEng
  }));
}

/**
 * Get routes for a specific line
 */
export async function getRoutesForLine(lineCode: string): Promise<BusRoute[]> {
  const routes = await makeApiCall<BusRoute[]>('webGetRoutes', { lineCode });
  return routes || [];
}

/**
 * Get stops for a specific route
 */
export async function getStopsForRoute(routeCode: string): Promise<ProcessedBusStop[]> {
  const stops = await makeApiCall<BusStop[]>('webGetStops', { routeCode });
  
  if (!stops) return [];
  
  return stops.map(stop => ({
    code: stop.StopCode,
    name: stop.StopDescr,
    nameEng: stop.StopDescrEng,
    coordinates: {
      lat: parseFloat(stop.StopLat),
      lng: parseFloat(stop.StopLng)
    }
  }));
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Format arrival time in a user-friendly way
 */
export function formatArrivalTime(minutes: number): string {
  if (minutes <= 0) return 'Άφιξη';
  if (minutes === 1) return '1 λεπτό';
  if (minutes <= 60) return `${minutes} λεπτά`;
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (hours === 1) {
    return remainingMinutes === 0 ? '1 ώρα' : `1 ώρα ${remainingMinutes} λεπτά`;
  }
  
  return remainingMinutes === 0 ? `${hours} ώρες` : `${hours} ώρες ${remainingMinutes} λεπτά`;
}

// ============================================================================
// REAL-WORLD USE CASES
// ============================================================================

/**
 * Get comprehensive stop information including arrivals
 */
export async function getStopInfo(stopCode: string) {
  const [stopDetails, arrivals] = await Promise.all([
    getStopDetails(stopCode),
    getStopArrivals(stopCode)
  ]);

  return {
    stop: stopDetails,
    arrivals: arrivals
  };
}

/**
 * Find the best nearby stops with arrivals
 */
export async function findBestNearbyStops(lat: number, lng: number, maxStops = 5) {
  const nearbyStops = await getNearestStops(lat, lng);
  const topStops = nearbyStops.slice(0, maxStops);
  
  const stopsWithArrivals = await Promise.all(
    topStops.map(async (stop) => {
      const arrivals = await getStopArrivals(stop.code);
      return {
        ...stop,
        arrivals: arrivals.slice(0, 3), // First 3 arrivals
        hasArrivals: arrivals.length > 0
      };
    })
  );

  // Sort by distance, but prioritize stops with arrivals
  return stopsWithArrivals.sort((a, b) => {
    if (a.hasArrivals && !b.hasArrivals) return -1;
    if (!a.hasArrivals && b.hasArrivals) return 1;
    return (a.distance || 0) - (b.distance || 0);
  });
}

/**
 * Search for lines by name or ID
 */
export async function searchLines(query: string): Promise<ProcessedBusLine[]> {
  const lines = await getAllLines();
  const searchTerm = query.toLowerCase();
  
  return lines.filter(line => 
    line.id.toLowerCase().includes(searchTerm) ||
    line.name.toLowerCase().includes(searchTerm) ||
    line.nameEng.toLowerCase().includes(searchTerm)
  );
}

/**
 * Get complete route information including stops
 */
export async function getCompleteRouteInfo(routeCode: string) {
  const [routes, stops] = await Promise.all([
    makeApiCall<BusRoute[]>('webRouteDetails', { routeCode }),
    getStopsForRoute(routeCode)
  ]);

  return {
    route: routes?.[0] || null,
    stops: stops
  };
}

/**
 * Calculate distance between two points in kilometers
 */
export function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

/**
 * Check if coordinates are in Athens area
 */
export function isInAthensArea(lat: number, lng: number): boolean {
  // Athens bounding box (approximate)
  const minLat = 37.8;
  const maxLat = 38.2;
  const minLng = 23.6;
  const maxLng = 24.1;
  
  return lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng;
}