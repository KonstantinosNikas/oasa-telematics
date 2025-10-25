import { useState, useEffect } from 'react';
import { getAllLines, getRoutesForLine, getStopsForRoute } from '../utils/oasa-api-examples';
import type { ProcessedBusLine, BusRoute, ProcessedBusStop } from '../types/oasa-api.types';

export default function LineSearchWidget() {
  const [allLines, setAllLines] = useState<ProcessedBusLine[]>([]);
  const [filteredLines, setFilteredLines] = useState<ProcessedBusLine[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLine, setSelectedLine] = useState<ProcessedBusLine | null>(null);
  const [routes, setRoutes] = useState<BusRoute[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<BusRoute | null>(null);
  const [stops, setStops] = useState<ProcessedBusStop[]>([]);
  const [loading, setLoading] = useState({
    lines: false,
    routes: false,
    stops: false
  });
  const [error, setError] = useState<string | null>(null);

  // Load all lines on component mount
  useEffect(() => {
    const loadLines = async () => {
      setLoading(prev => ({ ...prev, lines: true }));
      try {
        const linesData = await getAllLines();
        setAllLines(linesData);
        setFilteredLines(linesData);
      } catch (err) {
        setError('Σφάλμα κατά τη φόρτωση γραμμών');
        console.error('Error loading lines:', err);
      } finally {
        setLoading(prev => ({ ...prev, lines: false }));
      }
    };

    loadLines();
  }, []);

  // Filter lines based on search term
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredLines(allLines);
      return;
    }

    const searchLower = searchTerm.toLowerCase();
    const filtered = allLines.filter(line =>
      line.id.toLowerCase().includes(searchLower) ||
      line.name.toLowerCase().includes(searchLower) ||
      line.nameEng.toLowerCase().includes(searchLower)
    );
    
    setFilteredLines(filtered);
  }, [searchTerm, allLines]);

  const selectLine = async (line: ProcessedBusLine) => {
    setSelectedLine(line);
    setSelectedRoute(null);
    setStops([]);
    setRoutes([]);

    setLoading(prev => ({ ...prev, routes: true }));
    try {
      const routesData = await getRoutesForLine(line.code);
      setRoutes(routesData);
    } catch (err) {
      console.error('Error loading routes:', err);
    } finally {
      setLoading(prev => ({ ...prev, routes: false }));
    }
  };

  const selectRoute = async (route: BusRoute) => {
    setSelectedRoute(route);
    setStops([]);

    setLoading(prev => ({ ...prev, stops: true }));
    try {
      const stopsData = await getStopsForRoute(route.RouteCode);
      setStops(stopsData);
    } catch (err) {
      console.error('Error loading stops:', err);
    } finally {
      setLoading(prev => ({ ...prev, stops: false }));
    }
  };

  const clearSelection = () => {
    setSelectedLine(null);
    setSelectedRoute(null);
    setRoutes([]);
    setStops([]);
  };

  return (
    <div className="widget-container">
      <h2>🚇 Αναζήτηση Γραμμών</h2>

      {/* Search Input */}
      <div className="search-section">
        <div className="search-input-group">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Αναζήτηση γραμμής (αριθμός ή όνομα)..."
            className="search-input"
          />
          {searchTerm && (
            <button 
              onClick={() => setSearchTerm('')}
              className="clear-search-button"
              title="Καθαρισμός αναζήτησης"
            >
              ❌
            </button>
          )}
        </div>
        
        {selectedLine && (
          <button onClick={clearSelection} className="back-button">
            ← Πίσω στη λίστα γραμμών
          </button>
        )}
      </div>

      {error && (
        <div className="error-message">
          ❌ {error}
        </div>
      )}

      {/* Lines List */}
      {!selectedLine && (
        <div className="lines-section">
          {loading.lines ? (
            <div className="loading-state">
              <div className="loading-spinner"></div>
              <p>Φόρτωση γραμμών...</p>
            </div>
          ) : (
            <>
              <div className="results-info">
                <p>📊 Βρέθηκαν {filteredLines.length} από {allLines.length} γραμμές</p>
              </div>
              
              <div className="lines-grid">
                {filteredLines.slice(0, 50).map((line) => (
                  <button
                    key={line.code}
                    onClick={() => selectLine(line)}
                    className="line-card"
                  >
                    <div className="line-number">{line.id}</div>
                    <div className="line-info">
                      <div className="line-name">{line.name}</div>
                      <div className="line-name-eng">{line.nameEng}</div>
                    </div>
                    <div className="line-arrow">→</div>
                  </button>
                ))}
              </div>

              {filteredLines.length > 50 && (
                <div className="pagination-info">
                  <p>📝 Εμφανίζονται τα πρώτα 50 αποτελέσματα. Χρησιμοποιήστε αναζήτηση για περισσότερη ακρίβεια.</p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Selected Line Details */}
      {selectedLine && (
        <div className="line-details">
          <div className="line-header">
            <h3>🚌 Γραμμή {selectedLine.id}</h3>
            <p className="line-description">{selectedLine.name}</p>
            <p className="line-description-eng">{selectedLine.nameEng}</p>
          </div>

          {/* Routes */}
          <div className="routes-section">
            <h4>🗺️ Δρομολόγια</h4>
            {loading.routes ? (
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p>Φόρτωση δρομολογίων...</p>
              </div>
            ) : routes.length > 0 ? (
              <div className="routes-list">
                {routes.map((route) => (
                  <button
                    key={route.RouteCode}
                    onClick={() => selectRoute(route)}
                    className={`route-card ${selectedRoute?.RouteCode === route.RouteCode ? 'selected' : ''}`}
                  >
                    <div className="route-info">
                      <div className="route-name">{route.RouteDescr}</div>
                      <div className="route-name-eng">{route.RouteDescrEng}</div>
                      <div className="route-code">#{route.RouteCode}</div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="no-routes">
                <p>😔 Δεν βρέθηκαν δρομολόγια για αυτή τη γραμμή</p>
              </div>
            )}
          </div>

          {/* Stops */}
          {selectedRoute && (
            <div className="stops-section">
              <h4>🚏 Στάσεις Δρομολογίου</h4>
              <p className="route-description">{selectedRoute.RouteDescr}</p>
              
              {loading.stops ? (
                <div className="loading-state">
                  <div className="loading-spinner"></div>
                  <p>Φόρτωση στάσεων...</p>
                </div>
              ) : stops.length > 0 ? (
                <div className="stops-list">
                  {stops.map((stop, index) => (
                    <div key={stop.code} className="stop-item">
                      <div className="stop-number">{index + 1}</div>
                      <div className="stop-info">
                        <div className="stop-name">{stop.name}</div>
                        <div className="stop-name-eng">{stop.nameEng}</div>
                        <div className="stop-code">#{stop.code}</div>
                      </div>
                      <div className="stop-coordinates">
                        📍 {stop.coordinates.lat.toFixed(4)}, {stop.coordinates.lng.toFixed(4)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="no-stops">
                  <p>😔 Δεν βρέθηκαν στάσεις για αυτό το δρομολόγιο</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}