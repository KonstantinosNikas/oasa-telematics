# 🚀 Γρήγορη Εκκίνηση - OASA API

Αυτός ο οδηγός θα σας βοηθήσει να ξεκινήσετε γρήγορα με το OASA Telematics API στο React project σας.

## 📦 Εγκατάσταση

Τα αρχεία είναι ήδη στο project σας. Απλά κάντε import ό,τι χρειάζεστε:

```typescript
import { oasaApi, useStopArrivals, getStopArrivals } from './src/oasa-api';
```

## 🏃‍♂️ Πρώτα Βήματα

### 1. Βρείτε κοντινές στάσεις

```typescript
import { getNearestStops } from './src/oasa-api';

// Χρησιμοποιήστε geolocation για να βρείτε την τοποθεσία
navigator.geolocation.getCurrentPosition(async (position) => {
  const { latitude, longitude } = position.coords;
  const nearbyStops = await getNearestStops(latitude, longitude);
  
  console.log('Κοντινές στάσεις:', nearbyStops);
});
```

### 2. Δείτε τα επερχόμενα λεωφορεία

```typescript
import { useStopArrivals } from './src/oasa-api';

function StopArrivals({ stopCode }: { stopCode: string }) {
  const { data: arrivals, loading, error } = useStopArrivals(stopCode);

  if (loading) return <div>Φόρτωση...</div>;
  if (error) return <div>Σφάλμα: {error.message}</div>;

  return (
    <div>
      <h3>Επερχόμενα λεωφορεία</h3>
      {arrivals?.map((arrival, index) => (
        <div key={index}>
          Λεωφορείο {arrival.veh_code}: {arrival.btime2} λεπτά
        </div>
      ))}
    </div>
  );
}
```

### 3. Αναζητήστε γραμμές

```typescript
import { useLines, searchLines } from './src/oasa-api';

function LineSearch() {
  const { data: allLines } = useLines();
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState([]);

  useEffect(() => {
    if (allLines && searchTerm) {
      const filtered = allLines.filter(line => 
        line.LineID.includes(searchTerm) || 
        line.LineDescr.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setResults(filtered);
    }
  }, [allLines, searchTerm]);

  return (
    <div>
      <input
        type="text"
        placeholder="Αναζήτηση γραμμής..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
      {results.map(line => (
        <div key={line.LineCode}>
          {line.LineID} - {line.LineDescr}
        </div>
      ))}
    </div>
  );
}
```

## 📱 Παράδειγμα Πλήρους Component

```typescript
import React, { useState, useEffect } from 'react';
import {
  useNearbyStops,
  useStopArrivals,
  formatArrivalTime,
  ProcessedBusStop
} from './src/oasa-api';

export function NearbyStopsWidget() {
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [selectedStop, setSelectedStop] = useState<string | null>(null);

  // Get user location
  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      },
      (error) => console.error('Geolocation error:', error)
    );
  }, []);

  // Get nearby stops
  const { data: nearbyStops, loading: stopsLoading } = useNearbyStops(location);
  
  // Get arrivals for selected stop
  const { data: arrivals, loading: arrivalsLoading } = useStopArrivals(
    selectedStop || ''
  );

  if (stopsLoading) return <div>Εύρεση κοντινών στάσεων...</div>;

  return (
    <div className="nearby-stops-widget">
      <h2>🚏 Κοντινές Στάσεις</h2>
      
      {/* Stops list */}
      <div className="stops-list">
        {nearbyStops?.slice(0, 5).map((stop) => (
          <div
            key={stop.StopCode}
            className={`stop-item ${selectedStop === stop.StopCode ? 'selected' : ''}`}
            onClick={() => setSelectedStop(stop.StopCode)}
          >
            <h3>{stop.StopDescr}</h3>
            <p>📍 {stop.Distance && `${parseInt(stop.Distance)}μ`}</p>
          </div>
        ))}
      </div>

      {/* Arrivals for selected stop */}
      {selectedStop && (
        <div className="arrivals-section">
          <h3>🚌 Επερχόμενα Λεωφορεία</h3>
          {arrivalsLoading ? (
            <div>Φόρτωση αφίξεων...</div>
          ) : arrivals?.length ? (
            <div className="arrivals-list">
              {arrivals.map((arrival, index) => (
                <div key={index} className="arrival-item">
                  <span className="vehicle">🚌 {arrival.veh_code}</span>
                  <span className="time">
                    ⏱️ {formatArrivalTime(parseInt(arrival.btime2))}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div>Δεν υπάρχουν επερχόμενα λεωφορεία</div>
          )}
        </div>
      )}
    </div>
  );
}
```

## 🎨 CSS για το παράδειγμα

```css
.nearby-stops-widget {
  max-width: 400px;
  padding: 20px;
  border-radius: 12px;
  background: #f8f9fa;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.stops-list {
  margin-bottom: 20px;
}

.stop-item {
  padding: 12px;
  border: 2px solid #e9ecef;
  border-radius: 8px;
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.stop-item:hover {
  border-color: #007bff;
  background: white;
}

.stop-item.selected {
  border-color: #007bff;
  background: #e3f2fd;
}

.stop-item h3 {
  margin: 0 0 4px 0;
  font-size: 14px;
  color: #212529;
}

.stop-item p {
  margin: 0;
  font-size: 12px;
  color: #6c757d;
}

.arrivals-section {
  border-top: 1px solid #dee2e6;
  padding-top: 15px;
}

.arrivals-list {
  max-height: 200px;
  overflow-y: auto;
}

.arrival-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  border-radius: 6px;
  background: white;
  margin-bottom: 6px;
  border-left: 4px solid #28a745;
}

.vehicle {
  font-weight: 600;
  color: #495057;
}

.time {
  color: #28a745;
  font-weight: 500;
}
```

## 🔧 Χρήσιμα Tips

### 1. Error Handling
```typescript
import { formatApiError } from './src/oasa-api';

const { data, error } = useStopArrivals(stopCode);

if (error) {
  const userFriendlyMessage = formatApiError(error);
  return <div className="error">{userFriendlyMessage}</div>;
}
```

### 2. Performance με useMemo
```typescript
const sortedArrivals = useMemo(() => {
  return arrivals?.sort((a, b) => 
    parseInt(a.btime2) - parseInt(b.btime2)
  ) || [];
}, [arrivals]);
```

### 3. Auto-refresh
```typescript
// Το useStopArrivals ανανεώνεται αυτόματα κάθε 30 δευτερόλεπτα
const { data: arrivals } = useStopArrivals(stopCode, 30000);
```

## 📚 Επόμενα Βήματα

1. Διαβάστε το [πλήρες documentation](./docs/OASA_API_Guide.md)
2. Δείτε τα [TypeScript types](./src/types/oasa-api.types.ts)
3. Εξερευνήστε τα [παραδείγματα](./src/utils/oasa-api-examples.ts)
4. Χρησιμοποιήστε το [API client](./src/utils/oasa-api-client.ts)

## 🆘 Βοήθεια

Αν αντιμετωπίζετε προβλήματα:

1. Ελέγξτε το browser console για errors
2. Βεβαιωθείτε ότι έχετε σύνδεση στο internet
3. Δοκιμάστε με διαφορετικό stop code
4. Ελέγξτε αν τα coordinates είναι σωστά

---

**Καλή κωδικοποίηση! 🚀**