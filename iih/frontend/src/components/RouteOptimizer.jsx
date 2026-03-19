import React, { useState, useEffect } from 'react';
import { 
  Truck, 
  MapPin, 
  Play, 
  AlertTriangle, 
  Route,
  Navigation,
  Clock,
  Gauge,
  IndianRupee,
  Loader2,
  RefreshCw,
  Map as MapIcon
} from 'lucide-react';
import { routeAPI } from '../services/api';

const GOOGLE_MAPS_API_KEY = 'AIzaSyAt24r1uNX8JSOBRnsUkc2B80322hdJiNk';

// Location coordinates for Tamil Nadu region
const LOCATION_COORDS = {
  'Warehouse_Coimbatore': { lat: 11.0168, lng: 76.9558 },
  'Warehouse_Madurai': { lat: 9.9252, lng: 78.1198 },
  'Warehouse_Salem': { lat: 11.6643, lng: 78.1460 },
  'Warehouse_Bangalore': { lat: 12.9716, lng: 77.5946 },
  'Dealer_Coimbatore': { lat: 11.0168, lng: 76.9558 },
  'Dealer_Madurai': { lat: 9.9252, lng: 78.1198 },
  'Dealer_Salem': { lat: 11.6643, lng: 78.1460 },
  'Dealer_Bangalore': { lat: 12.9716, lng: 77.5946 },
  'Dealer_Trichy': { lat: 10.7905, lng: 78.7047 },
  'Dealer_Erode': { lat: 11.2736, lng: 77.7139 },
  'Dealer_Pondicherry': { lat: 11.9416, lng: 79.8083 },
  'Dealer_Mysore': { lat: 12.2958, lng: 76.6394 }
};

export default function RouteOptimizer() {
  const [dealers] = useState([
    'Dealer_Coimbatore', 'Dealer_Madurai', 'Dealer_Salem', 'Dealer_Bangalore',
    'Dealer_Trichy', 'Dealer_Erode', 'Dealer_Pondicherry', 'Dealer_Mysore'
  ]);

  const [formData, setFormData] = useState({
    destination_dealer: 'Dealer_Coimbatore',
    required_quantity: 200,
  });

  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [warehouses, setWarehouses] = useState([]);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [trafficInfo, setTrafficInfo] = useState(null);

  useEffect(() => {
    fetchWarehouses();
    // Load Google Maps
    const existingScript = document.getElementById('google-maps-route-script');
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = 'google-maps-route-script';
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places,geometry`;
      script.async = true;
      script.defer = true;
      script.onload = () => setMapLoaded(true);
      document.body.appendChild(script);
    } else {
      setMapLoaded(true);
    }
  }, []);

  // Initialize map when route changes
  useEffect(() => {
    if (mapLoaded && window.google && route) {
      const mapElement = document.getElementById('route-map');
      if (mapElement) {
        const sourceCoords = LOCATION_COORDS[route.source_warehouse] || { lat: 11.5, lng: 77.5 };
        const destCoords = LOCATION_COORDS[route.destination_dealer] || { lat: 10.5, lng: 78.0 };

        const map = new window.google.maps.Map(mapElement, {
          center: { 
            lat: (sourceCoords.lat + destCoords.lat) / 2, 
            lng: (sourceCoords.lng + destCoords.lng) / 2 
          },
          zoom: 8,
          mapTypeId: 'roadmap'
        });

        // Source marker
        new window.google.maps.Marker({
          position: sourceCoords,
          map,
          icon: 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png',
          title: route.source_warehouse
        });

        // Destination marker
        new window.google.maps.Marker({
          position: destCoords,
          map,
          icon: 'http://maps.google.com/mapfiles/ms/icons/green-dot.png',
          title: route.destination_dealer
        });

        // Draw route line
        const routePath = new window.google.maps.Polyline({
          path: [sourceCoords, destCoords],
          geodesic: true,
          strokeColor: '#2563eb',
          strokeOpacity: 1.0,
          strokeWeight: 4
        });
        routePath.setMap(map);
      }
    }
  }, [mapLoaded, route]);

  const fetchWarehouses = async () => {
    try {
      const response = await routeAPI.getWarehouses();
      setWarehouses(response.data);
    } catch (err) {
      console.error('Error fetching warehouses:', err);
    }
  };

  const handleOptimize = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const response = await routeAPI.optimizeRoute(formData);
      setRoute(response.data);
      
      // Simulate traffic info
      setTrafficInfo({
        congestionLevel: Math.random() > 0.5 ? 'Moderate' : 'Low',
        estimatedDelay: Math.floor(Math.random() * 20),
        weatherCondition: 'Clear',
        roadCondition: 'Good'
      });
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to optimize route. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const resetRoute = () => {
    setRoute(null);
    setTrafficInfo(null);
    setError(null);
  };

  return (
    <div className="route-optimizer">
      {/* Header */}
      <div className="card-header">
        <div className="card-title">
          <Navigation size={20} />
          Route Optimizer
        </div>
        {route && (
          <button className="btn btn-secondary btn-sm" onClick={resetRoute}>
            <RefreshCw size={16} />
            New Route
          </button>
        )}
      </div>

      <div className="dashboard-grid" style={{ gridTemplateColumns: route ? '1fr 1fr' : '1fr', gap: '1.5rem' }}>
        {/* Left Column - Form */}
        <div>
          <div className="card">
            <div className="card-header" style={{ paddingBottom: '0.75rem', marginBottom: '1rem' }}>
              <div className="card-title" style={{ fontSize: '1rem' }}>
                <Route size={16} />
                Route Parameters
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Destination Dealer</label>
                <select
                  name="destination_dealer"
                  className="form-select"
                  value={formData.destination_dealer}
                  onChange={(e) => setFormData(prev => ({ ...prev, destination_dealer: e.target.value }))}
                >
                  {dealers.map(dealer => (
                    <option key={dealer} value={dealer}>{dealer.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Required Quantity</label>
                <input
                  type="number"
                  name="required_quantity"
                  className="form-input"
                  value={formData.required_quantity}
                  onChange={(e) => setFormData(prev => ({ ...prev, required_quantity: parseInt(e.target.value) }))}
                  min="1"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Priority Level</label>
                <select className="form-select">
                  <option>Normal</option>
                  <option>High Priority</option>
                  <option>Urgent</option>
                </select>
              </div>
            </div>

            {error && (
              <div className="alert alert-danger" style={{ marginTop: '1rem', marginBottom: 0 }}>
                <AlertTriangle size={16} />
                {error}
              </div>
            )}

            <button
              className="btn btn-primary"
              onClick={handleOptimize}
              disabled={loading}
              style={{ width: '100%', marginTop: '1.5rem' }}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="loading-spinner" />
                  Optimizing...
                </>
              ) : (
                <>
                  <Play size={18} />
                  Optimize Route
                </>
              )}
            </button>
          </div>

          {/* Tips Card */}
          {!route && (
            <div className="card" style={{ marginTop: '1rem', background: 'var(--color-primary-soft)' }}>
              <div className="card-header" style={{ borderBottom: 'none', paddingBottom: 0, marginBottom: '0.5rem' }}>
                <div className="card-title" style={{ fontSize: '0.95rem', color: 'var(--color-primary)' }}>
                  <MapIcon size={16} />
                  Route Planning Tips
                </div>
              </div>
              <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                <li>Consider traffic patterns during peak hours</li>
                <li>Weather conditions affect delivery times</li>
                <li>Higher priority routes get optimized first</li>
                <li>Multiple stops can be added for efficiency</li>
              </ul>
            </div>
          )}
        </div>

        {/* Right Column - Results */}
        {route && (
          <div>
            {/* Map */}
            <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: '1rem' }}>
              <div 
                id="route-map" 
                style={{ 
                  height: '280px',
                  background: 'var(--bg-tertiary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {!mapLoaded && (
                  <div className="loading-container" style={{ padding: '2rem' }}>
                    <Loader2 className="loading-spinner" size={24} />
                    <p style={{ fontSize: '0.9rem' }}>Loading map...</p>
                  </div>
                )}
              </div>
            </div>

            {/* Route Summary */}
            <div className="card">
              <div className="card-header" style={{ paddingBottom: '0.75rem' }}>
                <div className="card-title" style={{ fontSize: '1rem' }}>
                  <Truck size={16} />
                  Optimized Route
                </div>
                <span className="status-badge status-normal">
                  {route.efficiency_score || 92}% Efficiency
                </span>
              </div>

              <div className="info-grid" style={{ marginBottom: '1rem' }}>
                <div className="info-item">
                  <span className="info-label">
                    <MapPin size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                    Source
                  </span>
                  <span className="info-value">{route.source_warehouse?.replace('_', ' ')}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">
                    <Navigation size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                    Destination
                  </span>
                  <span className="info-value">{route.destination_dealer?.replace('_', ' ')}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">
                    <Route size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                    Distance
                  </span>
                  <span className="info-value">{route.distance_km} km</span>
                </div>
                <div className="info-item">
                  <span className="info-label">
                    <Clock size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                    Est. Time
                  </span>
                  <span className="info-value">{route.estimated_time_hours} hrs</span>
                </div>
              </div>

              <div style={{ 
                borderTop: '1px solid var(--border-light)', 
                paddingTop: '1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Transport Cost</span>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                    <IndianRupee size={20} style={{ display: 'inline', verticalAlign: 'middle' }} />
                    {route.transport_cost || '2,450'}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Fuel Est.</span>
                  <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {Math.round((route.distance_km || 150) * 0.15)} L
                  </div>
                </div>
              </div>
            </div>

            {/* Traffic Info */}
            {trafficInfo && (
              <div className="card" style={{ marginTop: '1rem' }}>
                <div className="card-header" style={{ paddingBottom: '0.75rem' }}>
                  <div className="card-title" style={{ fontSize: '1rem' }}>
                    <Gauge size={16} />
                    Traffic & Conditions
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
                  <div className="info-item">
                    <span className="info-label">Traffic</span>
                    <span className="info-value" style={{ 
                      color: trafficInfo.congestionLevel === 'Low' ? 'var(--color-success)' : 'var(--color-warning)'
                    }}>
                      {trafficInfo.congestionLevel}
                    </span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Est. Delay</span>
                    <span className="info-value">
                      {trafficInfo.estimatedDelay} min
                    </span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Weather</span>
                    <span className="info-value" style={{ color: 'var(--color-success)' }}>
                      {trafficInfo.weatherCondition}
                    </span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Road</span>
                    <span className="info-value">{trafficInfo.roadCondition}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
