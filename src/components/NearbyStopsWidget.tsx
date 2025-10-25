import { useState, useEffect } from 'react';
import { getNearestStops, getStopArrivalsWithProperLineNames, formatArrivalTime } from '../utils/oasa-api-examples';
import type { ProcessedBusStop, ProcessedStopArrivalWithLine } from '../types/oasa-api.types';

interface NearbyStopsWidgetProps {
  userLocation: { lat: number; lng: number } | null;
}

interface StopWithArrivals extends ProcessedBusStop {
  arrivals: ProcessedStopArrivalWithLine[];
  loading: boolean;
}

export default function NearbyStopsWidget({ userLocation }: NearbyStopsWidgetProps) {
  const [stops, setStops] = useState<StopWithArrivals[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedStop, setSelectedStop] = useState<string | null>(null);

  // Load nearby stops when location is available
  useEffect(() => {
    console.log('NearbyStopsWidget: userLocation changed:', userLocation);
    if (!userLocation) {
      console.log('No user location available');
      return;
    }

    const loadNearbyStops = async () => {
      console.log('Loading nearby stops for location:', userLocation);
      setLoading(true);
      setError(null);
      
      try {
        const nearbyStops = await getNearestStops(userLocation.lat, userLocation.lng);
        console.log('Found nearby stops:', nearbyStops);
        console.log('Stops with distances:', nearbyStops.map(s => ({ name: s.name, distance: s.distance })));
        
        // Take first 8 stops and initialize with empty arrivals
        const stopsWithArrivals: StopWithArrivals[] = nearbyStops.slice(0, 8).map(stop => ({
          ...stop,
          arrivals: [],
          loading: false
        }));
        
        setStops(stopsWithArrivals);
      } catch (err) {
        console.error('Error loading nearby stops:', err);
        setError('Σφάλμα κατά τη φόρτωση κοντινών στάσεων');
      } finally {
        setLoading(false);
      }
    };

    loadNearbyStops();
  }, [userLocation]);

  // Load arrivals for selected stop
  const loadArrivals = async (stopCode: string) => {
    setStops(current => 
      current.map(stop => 
        stop.code === stopCode 
          ? { ...stop, loading: true }
          : stop
      )
    );

    try {
      const arrivals = await getStopArrivalsWithProperLineNames(stopCode);
      setStops(current => 
        current.map(stop => 
          stop.code === stopCode 
            ? { ...stop, arrivals: arrivals.slice(0, 5), loading: false }
            : stop
        )
      );
    } catch (err) {
      console.error('Error loading arrivals:', err);
      setStops(current => 
        current.map(stop => 
          stop.code === stopCode 
            ? { ...stop, loading: false }
            : stop
        )
      );
    }
  };

  const handleStopClick = (stopCode: string) => {
    if (selectedStop === stopCode) {
      setSelectedStop(null);
    } else {
      setSelectedStop(stopCode);
      loadArrivals(stopCode);
    }
  };

  if (!userLocation) {
    return (
      <div className="widget-container">
        <div className="location-prompt">
          <h2>📍 Κοντινές Στάσεις</h2>
          <div className="info-message">
            <p>Παρακαλώ επιτρέψτε την πρόσβαση στην τοποθεσία σας για να βρούμε κοντινές στάσεις.</p>
            <button 
              onClick={() => window.location.reload()}
              className="primary-button"
            >
              🔄 Επανάληψη
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="widget-container">
        <h2>📍 Κοντινές Στάσεις</h2>
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Αναζήτηση κοντινών στάσεων...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="widget-container">
        <h2>📍 Κοντινές Στάσεις</h2>
        <div className="error-state">
          <p>❌ {error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="secondary-button"
          >
            🔄 Δοκιμάστε ξανά
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="widget-container">
      <h2>📍 Κοντινές Στάσεις</h2>
      
      <div className="location-info">
        <p>📌 Βρέθηκαν {stops.length} στάσεις κοντά σας</p>
      </div>

      <div className="stops-grid">
        {stops.map((stop) => (
          <div 
            key={stop.code}
            className={`stop-card ${selectedStop === stop.code ? 'selected' : ''}`}
            onClick={() => handleStopClick(stop.code)}
          >
            <div className="stop-header">
              <h3 className="stop-name">{stop.name}</h3>
              <div className="stop-meta">
                <span className="stop-distance">
                  📏 {stop.distance ? (
                    stop.distance > 1000 
                      ? `${(stop.distance / 1000).toFixed(1)}km` 
                      : `${Math.round(stop.distance)}μ`
                  ) : 'N/A'}
                </span>
                <span className="stop-code">#{stop.code}</span>
              </div>
            </div>

            {selectedStop === stop.code && (
              <div className="stop-details">
                <h4>🚌 Επερχόμενα Λεωφορεία</h4>
                
                {stop.loading ? (
                  <div className="arrivals-loading">
                    <div className="loading-spinner small"></div>
                    <span>Φόρτωση αφίξεων...</span>
                  </div>
                ) : stop.arrivals.length > 0 ? (
                  <div className="arrivals-list">
                    {stop.arrivals.map((arrival, index) => (
                      <div key={index} className="arrival-item enhanced">
                        <div className="arrival-header">
                          <span className="bus-number">🚌 {arrival.lineName}</span> 
                          <span className="arrival-time">
                            ⏱️ {formatArrivalTime(arrival.minutesUntilArrival || 0)}
                          </span>
                        </div>
                        <div className="arrival-details">
                          <div className="line-description">{arrival.lineDescription}</div>
                          <div className="route-info">
                            <span className="route-points">📍 {arrival.route}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="no-arrivals">
                    <p>😴 Δεν υπάρχουν επερχόμενα λεωφορεία</p>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {stops.length === 0 && (
        <div className="empty-state">
          <p>🤷‍♂️ Δεν βρέθηκαν στάσεις στην περιοχή σας</p>
        </div>
      )}
    </div>
  );
}