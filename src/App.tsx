import { useState, useEffect } from "react";
import "./App.css";

// Components
import NearbyStopsWidget from "./components/NearbyStopsWidget.tsx";
import StopSearchWidget from "./components/StopSearchWidget.tsx";  
import LineSearchWidget from "./components/LineSearchWidget.tsx";
import ApiTestWidget from "./components/ApiTestWidget.tsx";

type TabType = 'nearby' | 'stops' | 'lines' | 'api-test';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('nearby');
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);

  // Get user location on mount
  useEffect(() => {
    console.log('App: Requesting user location...');
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          console.log('App: Got user location:', position.coords);
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.error('App: Geolocation error:', error);
          // Set a default location (Athens center) for testing
          console.log('App: Setting default location (Athens)');
          setUserLocation({
            lat: 37.9838, // Athens center
            lng: 23.7275
          });
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        }
      );
    } else {
      console.error('Geolocation is not supported by this browser');
      // Set default location
      setUserLocation({
        lat: 37.9838,
        lng: 23.7275
      });
    }
  }, []);

  const tabs = [
    { id: 'nearby' as TabType, label: '🚏 Κοντινές Στάσεις', icon: '📍' },
    { id: 'stops' as TabType, label: '🔍 Αναζήτηση Στάσης', icon: '🚌' },
    { id: 'lines' as TabType, label: '🚇 Γραμμές', icon: '🗺️' },
    { id: 'api-test' as TabType, label: '⚙️ API Test', icon: '🛠️' }
  ];

  return (
    <div className="app">
      <header className="app-header">
        <h1>🚌 OASA Live</h1>
        <p>Real-time πληροφορίες για τα μέσα μεταφοράς της Αθήνας</p>
      </header>

      <nav className="app-nav">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="tab-icon">{tab.icon}</span>
            <span className="tab-label">{tab.label}</span>
          </button>
        ))}
      </nav>

      <main className="app-main">
        {activeTab === 'nearby' && (
          <NearbyStopsWidget userLocation={userLocation} />
        )}
        
        {activeTab === 'stops' && (
          <StopSearchWidget />
        )}
        
        {activeTab === 'lines' && (
          <LineSearchWidget />
        )}
        
        {activeTab === 'api-test' && (
          <ApiTestWidget />
        )}
      </main>

      <footer className="app-footer">
        <p>
          📊 Powered by <a href="http://telematics.oasa.gr/" target="_blank" rel="noopener noreferrer">
            OASA Telematics API
          </a>
        </p>
      </footer>
    </div>
  );
}
