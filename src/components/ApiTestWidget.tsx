import { useState } from 'react';

export default function ApiTestWidget() {
  const [action, setAction] = useState('webGetLines');
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const actions = [
    { key: 'webGetLines', label: 'webGetLines - Όλες οι γραμμές', params: 0 },
    { key: 'getStopArrivals', label: 'getStopArrivals - Αφίξεις στάσης', params: 1, placeholder1: 'Κωδικός στάσης (π.χ. 400075)' },
    { key: 'webGetStops', label: 'webGetStops - Στάσεις δρομολογίου', params: 1, placeholder1: 'Κωδικός δρομολογίου' },
    { key: 'webGetRoutes', label: 'webGetRoutes - Δρομολόγια γραμμής', params: 1, placeholder1: 'Κωδικός γραμμής' },
    { key: 'getClosestStops', label: 'getClosestStops - Κοντινές στάσεις', params: 2, placeholder1: 'Latitude', placeholder2: 'Longitude' },
    { key: 'getBusLocation', label: 'getBusLocation - Θέση λεωφορείου', params: 1, placeholder1: 'Κωδικός δρομολογίου' },
    { key: 'getDailySchedule', label: 'getDailySchedule - Ημερήσιο πρόγραμμα', params: 1, placeholder1: 'Κωδικός γραμμής' },
    { key: 'getStopNameAndXY', label: 'getStopNameAndXY - Στοιχεία στάσης', params: 1, placeholder1: 'Κωδικός στάσης' },
    { key: 'webGetLangs', label: 'webGetLangs - Γλώσσες', params: 0 },
    { key: 'webGetMasterLines', label: 'webGetMasterLines - Master Lines', params: 0 }
  ];

  const API_BASE = '/oasa/api/';

  const buildUrl = (act: string, p1Val?: string, p2Val?: string) => {
    const params = new URLSearchParams();
    params.set('act', act);
    if (p1Val) params.set('p1', p1Val);
    if (p2Val) params.set('p2', p2Val);
    return `${API_BASE}?${params.toString()}`;
  };

  const callApi = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const selectedAction = actions.find(a => a.key === action);
    if (selectedAction && selectedAction.params >= 1 && !p1.trim()) {
      setError('Παρακαλώ συμπληρώστε την παράμετρο p1');
      return;
    }
    if (selectedAction && selectedAction.params >= 2 && !p2.trim()) {
      setError('Παρακαλώ συμπληρώστε την παράμετρο p2');
      return;
    }

    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const url = buildUrl(action, p1, p2);
      console.log('Making request to:', url);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Άγνωστο σφάλμα');
      console.error('API Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const selectedAction = actions.find(a => a.key === action);

  const formatResult = (data: any) => {
    if (!data) return '';
    
    try {
      return JSON.stringify(data, null, 2);
    } catch {
      return String(data);
    }
  };

  const getResultSummary = (data: any) => {
    if (!data) return '';
    
    if (Array.isArray(data)) {
      return `📊 Array με ${data.length} στοιχεία`;
    } else if (typeof data === 'object') {
      return `📦 Object με ${Object.keys(data).length} πεδία`;
    } else {
      return `📄 ${typeof data}`;
    }
  };

  return (
    <div className="widget-container">
      <h2>⚙️ API Test Interface</h2>
      <p className="widget-description">
        Δοκιμάστε τα διάφορα endpoints του OASA API για ανάπτυξη και debugging.
      </p>

      <form onSubmit={callApi} className="api-test-form">
        <div className="form-group">
          <label htmlFor="action">Endpoint:</label>
          <select 
            id="action"
            value={action} 
            onChange={(e) => {
              setAction(e.target.value);
              setP1('');
              setP2('');
              setResult(null);
              setError(null);
            }}
            className="select-input"
          >
            {actions.map((a) => (
              <option key={a.key} value={a.key}>
                {a.label}
              </option>
            ))}
          </select>
        </div>

        {selectedAction && selectedAction.params >= 1 && (
          <div className="form-group">
            <label htmlFor="p1">Παράμετρος 1:</label>
            <input
              id="p1"
              type="text"
              value={p1}
              onChange={(e) => setP1(e.target.value)}
              placeholder={selectedAction.placeholder1 || 'Παράμετρος 1'}
              className="text-input"
            />
          </div>
        )}

        {selectedAction && selectedAction.params >= 2 && (
          <div className="form-group">
            <label htmlFor="p2">Παράμετρος 2:</label>
            <input
              id="p2"
              type="text"
              value={p2}
              onChange={(e) => setP2(e.target.value)}
              placeholder={selectedAction.placeholder2 || 'Παράμετρος 2'}
              className="text-input"
            />
          </div>
        )}

        <button 
          type="submit" 
          disabled={loading}
          className="primary-button"
        >
          {loading ? '⏳ Φόρτωση...' : '🚀 Κλήση API'}
        </button>
      </form>

      {/* URL Preview */}
      <div className="url-preview">
        <h4>📡 URL που θα κληθεί:</h4>
        <code className="url-code">
          {buildUrl(action, p1, p2)}
        </code>
      </div>

      {error && (
        <div className="error-message">
          ❌ <strong>Σφάλμα:</strong> {error}
        </div>
      )}

      {result && (
        <div className="result-section">
          <div className="result-header">
            <h4>📋 Αποτέλεσμα</h4>
            <div className="result-summary">
              {getResultSummary(result)}
            </div>
          </div>
          
          <div className="result-content">
            <pre className="result-json">
              {formatResult(result)}
            </pre>
          </div>

          {Array.isArray(result) && result.length > 0 && (
            <div className="result-sample">
              <h5>🔍 Δείγμα πρώτου στοιχείου:</h5>
              <pre className="sample-json">
                {formatResult(result[0])}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Help section */}
      <div className="help-section">
        <details>
          <summary>💡 Βοήθεια & Παραδείγματα</summary>
          <div className="help-content">
            <h4>Δημοφιλή παραδείγματα:</h4>
            <ul>
              <li><strong>getStopArrivals:</strong> p1 = 400075 (ΗΣΑΠ Ν.ΦΑΛΗΡΟΥ)</li>
              <li><strong>getClosestStops:</strong> p1 = 37.9838, p2 = 23.7275 (Κέντρο Αθήνας)</li>
              <li><strong>webGetRoutes:</strong> p1 = 815 (Γραμμή Κανιγγος-Γκύζι)</li>
              <li><strong>webGetStops:</strong> p1 = 2033 (Δρομολόγιο)</li>
            </ul>
            
            <h4>Σημειώσεις:</h4>
            <ul>
              <li>Οι κωδικοί στάσεων είναι συνήθως 6ψήφιοι αριθμοί</li>
              <li>Οι συντεταγμένες πρέπει να είναι σε δεκαδική μορφή</li>
              <li>Κάποια endpoints μπορεί να επιστρέφουν κενό array αν δεν υπάρχουν δεδομένα</li>
            </ul>
          </div>
        </details>
      </div>
    </div>
  );
}