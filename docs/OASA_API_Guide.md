# 🚌 OASA Telematics API Guide

Ένας μοντέρνος οδηγός για το OASA Telematics API με πρακτικά παραδείγματα και βέλτιστες πρακτικές.

## 📋 Περιεχόμενα

- [🚀 Γρήγορη Εκκίνηση](#-γρήγορη-εκκίνηση)
- [🔗 Base URL](#-base-url)
- [📊 Κύρια Endpoints](#-κύρια-endpoints)
- [🛠️ Πρακτικά Παραδείγματα](#️-πρακτικά-παραδείγματα)
- [📚 Αναλυτικά Endpoints](#-αναλυτικά-endpoints)
- [⚡ Best Practices](#-best-practices)
- [🔧 Troubleshooting](#-troubleshooting)

## 🚀 Γρήγορη Εκκίνηση

Το OASA Telematics API σας επιτρέπει να έχετε πρόσβαση σε real-time πληροφορίες για τα μέσα μεταφοράς της Αθήνας.

### Βασική Χρήση

```javascript
// Απλό παράδειγμα με fetch
const response = await fetch('http://telematics.oasa.gr/api/?act=webGetLines');
const lines = await response.json();
console.log(lines);
```

## 🔗 Base URL

```
http://telematics.oasa.gr/api/
```

### Δομή URL
```
http://telematics.oasa.gr/api/?act={action}&p1={parameter1}&p2={parameter2}
```

## 📊 Κύρια Endpoints

### 🚏 Στάσεις & Αφίξεις

| Endpoint | Περιγραφή | Παράμετροι |
|----------|-----------|-----------|
| `getStopArrivals` | Επερχόμενα λεωφορεία σε στάση | `p1=stopcode` |
| `webGetStops` | Λίστα όλων των στάσεων | - |
| `getClosestStops` | Κοντινότερες στάσεις | `p1=latitude&p2=longitude` |
| `getStopNameAndXY` | Όνομα και συντεταγμένες στάσης | `p1=stopcode` |

### 🚌 Γραμμές & Δρομολόγια

| Endpoint | Περιγραφή | Παράμετροι |
|----------|-----------|-----------|
| `webGetLines` | Όλες οι γραμμές λεωφορείων | - |
| `webGetRoutes` | Δρομολόγια για γραμμή | `p1=linecode` |
| `getBusLocation` | Θέση λεωφορείου | `p1=routecode` |
| `webRouteDetails` | Λεπτομέρειες δρομολογίου | `p1=routecode` |

### 📅 Προγράμματα

| Endpoint | Περιγραφή | Παράμετροι |
|----------|-----------|-----------|
| `getDailySchedule` | Ημερήσιο πρόγραμμα | `p1=linecode` |
| `getScheduleDaysMasterline` | Ημέρες λειτουργίας | `p1=masterlinecode` |

## 🛠️ Πρακτικά Παραδείγματα

### 1. Βρες τα επερχόμενα λεωφορεία σε μια στάση

```javascript
async function getArrivals(stopCode) {
  try {
    const response = await fetch(
      `http://telematics.oasa.gr/api/?act=getStopArrivals&p1=${stopCode}`
    );
    const arrivals = await response.json();
    
    return arrivals.map(arrival => ({
      routeCode: arrival.route_code,
      vehicleCode: arrival.veh_code,
      minutesUntilArrival: parseInt(arrival.btime2)
    }));
  } catch (error) {
    console.error('Σφάλμα κατά τη λήψη αφίξεων:', error);
    return [];
  }
}

// Χρήση
const arrivals = await getArrivals('400075'); // ΗΣΑΠ Ν.ΦΑΛΗΡΟΥ
console.log(arrivals);
```

### 2. Βρες όλες τις γραμμές

```javascript
async function getAllLines() {
  try {
    const response = await fetch('http://telematics.oasa.gr/api/?act=webGetLines');
    const lines = await response.json();
    
    return lines.map(line => ({
      code: line.LineCode,
      id: line.LineID,
      name: line.LineDescr,
      nameEng: line.LineDescrEng
    }));
  } catch (error) {
    console.error('Σφάλμα κατά τη λήψη γραμμών:', error);
    return [];
  }
}
```

### 3. Βρες κοντινές στάσεις

```javascript
async function getNearbyStops(latitude, longitude) {
  try {
    const response = await fetch(
      `http://telematics.oasa.gr/api/?act=getClosestStops&p1=${latitude}&p2=${longitude}`
    );
    const stops = await response.json();
    
    return stops.map(stop => ({
      code: stop.StopCode,
      name: stop.StopDescr,
      nameEng: stop.StopDescrEng,
      distance: parseFloat(stop.Distance)
    }));
  } catch (error) {
    console.error('Σφάλμα κατά τη λήψη κοντινών στάσεων:', error);
    return [];
  }
}

// Χρήση με geolocation
navigator.geolocation.getCurrentPosition(async (position) => {
  const { latitude, longitude } = position.coords;
  const nearbyStops = await getNearbyStops(latitude, longitude);
  console.log(nearbyStops);
});
```

### 4. React Hook για OASA API

```javascript
import { useState, useEffect } from 'react';

function useOASAApi(endpoint, params = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const paramString = Object.entries(params)
          .map(([key, value], index) => `p${index + 1}=${value}`)
          .join('&');
        
        const url = `http://telematics.oasa.gr/api/?act=${endpoint}${paramString ? '&' + paramString : ''}`;
        const response = await fetch(url);
        const result = await response.json();
        
        setData(result);
        setError(null);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [endpoint, JSON.stringify(params)]);

  return { data, loading, error };
}

// Χρήση στο component
function StopArrivals({ stopCode }) {
  const { data: arrivals, loading, error } = useOASAApi('getStopArrivals', { stopCode });

  if (loading) return <div>Φόρτωση...</div>;
  if (error) return <div>Σφάλμα: {error.message}</div>;

  return (
    <ul>
      {arrivals?.map((arrival, index) => (
        <li key={index}>
          Λεωφορείο {arrival.veh_code} - {arrival.btime2} λεπτά
        </li>
      ))}
    </ul>
  );
}
```

## 📚 Αναλυτικά Endpoints

### getStopArrivals
**Περιγραφή:** Επιστρέφει τα λεωφορεία που αναμένονται σύντομα σε μια στάση.

**URL:** `http://telematics.oasa.gr/api/?act=getStopArrivals&p1={stopcode}`

**Παράμετροι:**
- `p1`: Κωδικός στάσης (stopcode)

**Response:**
```json
[
  {
    "route_code": "2033",
    "veh_code": "50328",
    "btime2": "5"
  }
]
```

**Πεδία Response:**
- `route_code`: Κωδικός δρομολογίου
- `veh_code`: Κωδικός οχήματος
- `btime2`: Λεπτά μέχρι την άφιξη

---

### webGetLines
**Περιγραφή:** Επιστρέφει όλες τις γραμμές λεωφορείων.

**URL:** `http://telematics.oasa.gr/api/?act=webGetLines`

**Response:**
```json
[
  {
    "LineCode": "815",
    "LineID": "021", 
    "LineDescr": "ΠΛΑΤΕΙΑ ΚΑΝΙΓΓΟΣ - ΓΚΥΖH",
    "LineDescrEng": "PLATEIA KANIGKOS - GKIZI"
  }
]
```

**Πεδία Response:**
- `LineCode`: Μοναδικός κωδικός γραμμής
- `LineID`: Αριθμός γραμμής (όπως εμφανίζεται)
- `LineDescr`: Περιγραφή γραμμής (Ελληνικά)
- `LineDescrEng`: Περιγραφή γραμμής (Αγγλικά)

---

### webGetStops
**Περιγραφή:** Επιστρέφει όλες τις στάσεις.

**URL:** `http://telematics.oasa.gr/api/?act=webGetStops&p1={routecode}`

**Response:**
```json
[
  {
    "StopCode": "400075",
    "StopDescr": "ΗΣΑΠ Ν.ΦΑΛΗΡΟΥ",
    "StopDescrEng": "ISAP N.FALIROU",
    "StopLat": "37.933826",
    "StopLng": "23.697348"
  }
]
```

---

### getClosestStops
**Περιγραφή:** Βρίσκει τις κοντινότερες στάσεις βάσει συντεταγμένων.

**URL:** `http://telematics.oasa.gr/api/?act=getClosestStops&p1={latitude}&p2={longitude}`

**Παράμετροι:**
- `p1`: Γεωγραφικό πλάτος (latitude)
- `p2`: Γεωγραφικό μήκος (longitude)

## ⚡ Best Practices

### 1. Error Handling
```javascript
async function safeApiCall(url) {
  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('API call failed:', error);
    return null;
  }
}
```

### 2. Rate Limiting & Caching
```javascript
class OASAApiClient {
  constructor() {
    this.cache = new Map();
    this.lastRequest = 0;
    this.minInterval = 1000; // 1 second between requests
  }

  async request(endpoint, params = {}) {
    const cacheKey = `${endpoint}_${JSON.stringify(params)}`;
    
    // Check cache first
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < 30000) { // 30 seconds cache
        return cached.data;
      }
    }

    // Rate limiting
    const timeSinceLastRequest = Date.now() - this.lastRequest;
    if (timeSinceLastRequest < this.minInterval) {
      await new Promise(resolve => 
        setTimeout(resolve, this.minInterval - timeSinceLastRequest)
      );
    }

    const paramString = Object.entries(params)
      .map(([key, value], index) => `p${index + 1}=${value}`)
      .join('&');
    
    const url = `http://telematics.oasa.gr/api/?act=${endpoint}${paramString ? '&' + paramString : ''}`;
    
    this.lastRequest = Date.now();
    const data = await safeApiCall(url);
    
    // Cache the result
    this.cache.set(cacheKey, {
      data,
      timestamp: Date.now()
    });

    return data;
  }
}
```

### 3. TypeScript Support
```typescript
interface StopArrival {
  route_code: string;
  veh_code: string;
  btime2: string;
}

interface BusLine {
  LineCode: string;
  LineID: string;
  LineDescr: string;
  LineDescrEng: string;
}

interface BusStop {
  StopCode: string;
  StopDescr: string;
  StopDescrEng: string;
  StopLat: string;
  StopLng: string;
  Distance?: string;
}
```

## 🔧 Troubleshooting

### Συνήθη Προβλήματα

1. **CORS Issues**
   - Το API δεν υποστηρίζει CORS για browser requests
   - Λύση: Χρησιμοποιήστε proxy server ή κάντε τα requests από backend

2. **Empty Responses**
   - Ελέγξτε αν οι παράμετροι είναι σωστοί
   - Κάποια endpoints επιστρέφουν κενό array αν δεν υπάρχουν δεδομένα

3. **Rate Limiting**
   - Αποφύγετε πολλαπλά requests σε σύντομο χρονικό διάστημα
   - Implement caching για συχνά χρησιμοποιούμενα δεδομένα

### Debugging Tips

```javascript
// Enable detailed logging
function logApiCall(endpoint, params, response) {
  console.group(`🚌 OASA API: ${endpoint}`);
  console.log('Parameters:', params);
  console.log('Response:', response);
  console.log('Response length:', Array.isArray(response) ? response.length : 'Not array');
  console.groupEnd();
}
```

## 📞 Υποστήριξη

- **Επίσημη Τεκμηρίωση:** [https://oasa-telematics-api.readthedocs.io/](https://oasa-telematics-api.readthedocs.io/)
- **OASA Website:** [http://telematics.oasa.gr/](http://telematics.oasa.gr/)

---

*Αυτός ο οδηγός δημιουργήθηκε για να κάνει το OASA API πιο προσιτό στους developers. Για επιπλέον βοήθεια ή προτάσεις, δημιουργήστε ένα issue στο repository.*