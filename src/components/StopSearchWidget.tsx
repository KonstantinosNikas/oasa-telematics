import { useState, useEffect } from 'react';
import { getStopDetails, getStopArrivalsWithProperLineNames, formatArrivalTime } from '../utils/oasa-api-examples';
import type { ProcessedStopArrivalWithLine, ProcessedBusStop } from '../types/oasa-api.types';

export default function StopSearchWidget() {
  const [stopCode, setStopCode] = useState('');
  const [stopDetails, setStopDetails] = useState<ProcessedBusStop | null>(null);
  const [arrivals, setArrivals] = useState<ProcessedStopArrivalWithLine[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);

  // Popular stop codes for quick access
  const popularStops = [
    { code: '400075', name: 'ΗΣΑΠ Ν.ΦΑΛΗΡΟΥ' },
    { code: '100003', name: 'ΠΛΑΤΕΙΑ ΣΥΝΤΑΓΜΑΤΟΣ' },
    { code: '100001', name: 'ΠΛΑΤΕΙΑ ΟΜΟΝΟΙΑΣ' },
    { code: '210010', name: 'ΣΤΑΘΜΟΣ ΛΑΡΙΣΗΣ' },
    { code: '300001', name: 'ΜΟΝΑΣΤΗΡΑΚΙ' },
    { code: '040001', name: 'ΠΛΑΤΕΙΑ ΚΑΝΙΓΓΟΣ' }
  ];

  const searchStop = async (code: string) => {
    if (!code.trim()) {
      setError('Παρακαλώ εισάγετε κωδικό στάσης');
      return;
    }

    setLoading(true);
    setError(null);
    setStopDetails(null);
    setArrivals([]);

    try {
      // Load stop details and arrivals in parallel
      const [details, arrivalsData] = await Promise.all([
        getStopDetails(code),
        getStopArrivalsWithProperLineNames(code)
      ]);

      if (!details) {
        setError(`Δεν βρέθηκε στάση με κωδικό: ${code}`);
        return;
      }

      setStopDetails(details);
      setArrivals(arrivalsData);
    } catch (err) {
      setError('Σφάλμα κατά την αναζήτηση στάσης');
      console.error('Error searching stop:', err);
    } finally {
      setLoading(false);
    }
  };

  const refreshArrivals = async () => {
    if (!stopCode) return;
    
    try {
      const arrivalsData = await getStopArrivalsWithProperLineNames(stopCode);
      setArrivals(arrivalsData);
    } catch (err) {
      console.error('Error refreshing arrivals:', err);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    searchStop(stopCode);
  };

  // Auto-refresh effect
  useEffect(() => {
    if (!autoRefresh || !stopCode) return;

    const interval = setInterval(refreshArrivals, 30000); // Every 30 seconds
    return () => clearInterval(interval);
  }, [autoRefresh, stopCode]);

  return (
    <div className="widget-container">
      <h2>🔍 Αναζήτηση Στάσης</h2>

      <form onSubmit={handleSubmit} className="search-form">
        <div className="search-input-group">
          <input
            type="text"
            value={stopCode}
            onChange={(e) => setStopCode(e.target.value)}
            placeholder="Εισάγετε κωδικό στάσης (π.χ. 400075)"
            className="search-input"
            maxLength={6}
          />
          <button 
            type="submit" 
            disabled={loading}
            className="search-button"
          >
            {loading ? '⏳' : '🔍'}
          </button>
        </div>
      </form>

      {/* Popular stops quick buttons */}
      <div className="popular-stops">
        <h3>🌟 Δημοφιλείς Στάσεις</h3>
        <div className="popular-stops-grid">
          {popularStops.map((stop) => (
            <button
              key={stop.code}
              onClick={() => {
                setStopCode(stop.code);
                searchStop(stop.code);
              }}
              className="popular-stop-button"
            >
              <span className="stop-name">{stop.name}</span>
              <span className="stop-code">#{stop.code}</span>
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="error-message">
          ❌ {error}
        </div>
      )}

      {stopDetails && (
        <div className="stop-info">
          <div className="stop-header">
            <h3>{stopDetails.name}</h3>
            <div className="stop-meta">
              <span className="stop-code">#{stopDetails.code}</span>
              <span className="coordinates">
                📍 {stopDetails.coordinates.lat.toFixed(6)}, {stopDetails.coordinates.lng.toFixed(6)}
              </span>
            </div>
          </div>

          <div className="arrivals-section">
            <div className="arrivals-header">
              <h4>🚌 Επερχόμενα Λεωφορεία</h4>
              <div className="arrivals-controls">
                <label className="auto-refresh-toggle">
                  <input
                    type="checkbox"
                    checked={autoRefresh}
                    onChange={(e) => setAutoRefresh(e.target.checked)}
                  />
                  <span>🔄 Auto-refresh</span>
                </label>
                <button 
                  onClick={refreshArrivals}
                  className="refresh-button"
                  title="Ανανέωση αφίξεων"
                >
                  🔄
                </button>
              </div>
            </div>

            {loading && (
              <div className="arrivals-loading">
                <div className="loading-spinner"></div>
                <span>Φόρτωση αφίξεων...</span>
              </div>
            )}

            {!loading && arrivals.length > 0 && (
              <div className="arrivals-list">
                {arrivals.map((arrival, index) => (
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
            )}

            {!loading && arrivals.length === 0 && stopDetails && (
              <div className="no-arrivals">
                <p>😴 Δεν υπάρχουν επερχόμενα λεωφορεία αυτή τη στιγμή</p>
                <button onClick={refreshArrivals} className="secondary-button">
                  🔄 Δοκιμάστε ξανά
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}