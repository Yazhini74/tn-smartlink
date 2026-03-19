import React, { useState, useEffect, useCallback } from 'react';
import { 
  Truck, 
  MapPin, 
  Navigation, 
  Clock, 
  RefreshCw, 
  AlertCircle,
  Filter,
  Search,
  Route,
  TrafficCone
} from 'lucide-react';

// Google Maps API Key
const GOOGLE_MAPS_API_KEY = 'AIzaSyAt24r1uNX8JSOBRnsUkc2B80322hdJiNk';

// Mock vehicle data for demonstration
const MOCK_VEHICLES = [
  {
    id: 'VH-001',
    driver: 'Rajesh Kumar',
    type: 'Heavy Truck',
    status: 'In Transit',
    location: { lat: 11.0168, lng: 76.9558 }, // Coimbatore
    destination: { lat: 9.9252, lng: 78.1198 }, // Madurai
    route: [
      { lat: 11.0168, lng: 76.9558 },
      { lat: 10.7, lng: 77.5 },
      { lat: 10.3, lng: 77.8 },
      { lat: 9.9252, lng: 78.1198 }
    ],
    eta: '2h 15m',
    speed: 65,
    distance: 145,
    progress: 65,
    cargo: 'Auto Parts - 500 units',
    alerts: []
  },
  {
    id: 'VH-002',
    driver: 'Suresh Patel',
    type: 'Delivery Van',
    status: 'In Transit',
    location: { lat: 12.9716, lng: 77.5946 }, // Bangalore
    destination: { lat: 11.0168, lng: 76.9558 }, // Coimbatore
    route: [
      { lat: 12.9716, lng: 77.5946 },
      { lat: 12.5, lng: 77.3 },
      { lat: 12, lng: 77 },
      { lat: 11.5, lng: 76.8 },
      { lat: 11.0168, lng: 76.9558 }
    ],
    eta: '3h 45m',
    speed: 58,
    distance: 280,
    progress: 30,
    cargo: 'Electronics - 120 units',
    alerts: ['Traffic delay expected']
  },
  {
    id: 'VH-003',
    driver: 'Mohan Singh',
    type: 'Container Truck',
    status: 'Loading',
    location: { lat: 11.6643, lng: 78.1460 }, // Salem
    destination: { lat: 12.9716, lng: 77.5946 }, // Bangalore
    route: [
      { lat: 11.6643, lng: 78.1460 },
      { lat: 11.9, lng: 77.9 },
      { lat: 12.3, lng: 77.7 },
      { lat: 12.9716, lng: 77.5946 }
    ],
    eta: '4h 20m',
    speed: 0,
    distance: 195,
    progress: 0,
    cargo: 'Machinery Parts - 80 units',
    alerts: []
  },
  {
    id: 'VH-004',
    driver: 'Arun Kumar',
    type: 'Refrigerated Truck',
    status: 'Delivered',
    location: { lat: 10.7905, lng: 78.7047 }, // Trichy
    destination: { lat: 10.7905, lng: 78.7047 },
    route: [],
    eta: 'Completed',
    speed: 0,
    distance: 120,
    progress: 100,
    cargo: 'Pharmaceuticals - 200 units',
    alerts: []
  },
  {
    id: 'VH-005',
    driver: 'Vijay Raj',
    type: 'Heavy Truck',
    status: 'In Transit',
    location: { lat: 11.2736, lng: 78.1460 }, // Erode
    destination: { lat: 12.9716, lng: 77.5946 }, // Bangalore
    route: [
      { lat: 11.2736, lng: 78.1460 },
      { lat: 11.5, lng: 77.9 },
      { lat: 12, lng: 77.7 },
      { lat: 12.5, lng: 77.6 },
      { lat: 12.9716, lng: 77.5946 }
    ],
    eta: '3h 10m',
    speed: 62,
    distance: 265,
    progress: 45,
    cargo: 'Textiles - 350 units',
    alerts: ['High traffic area ahead']
  }
];

// Location coordinates for map markers
const LOCATION_MARKERS = [
  { name: 'Warehouse Coimbatore', lat: 11.0168, lng: 76.9558, type: 'warehouse' },
  { name: 'Warehouse Bangalore', lat: 12.9716, lng: 77.5946, type: 'warehouse' },
  { name: 'Warehouse Salem', lat: 11.6643, lng: 78.1460, type: 'warehouse' },
  { name: 'Dealer Madurai', lat: 9.9252, lng: 78.1198, type: 'dealer' },
  { name: 'Dealer Trichy', lat: 10.7905, lng: 78.7047, type: 'dealer' },
  { name: 'Dealer Erode', lat: 11.2736, lng: 78.1460, type: 'dealer' },
];

export default function VehicleTracker() {
  const [vehicles, setVehicles] = useState(MOCK_VEHICLES);
  const [filteredVehicles, setFilteredVehicles] = useState(MOCK_VEHICLES);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Load Google Maps API
  useEffect(() => {
    const existingScript = document.getElementById('google-maps-script');
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = 'google-maps-script';
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places,directions,geometry`;
      script.async = true;
      script.defer = true;
      script.onload = () => setMapLoaded(true);
      document.body.appendChild(script);
    } else {
      setMapLoaded(true);
    }
  }, []);

  // Initialize map
  useEffect(() => {
    if (mapLoaded && window.google) {
      const mapElement = document.getElementById('google-map');
      if (mapElement) {
        const map = new window.google.maps.Map(mapElement, {
          center: { lat: 11.5, lng: 77.5 },
          zoom: 8,
          mapTypeId: 'roadmap',
          styles: [
            {
              featureType: 'poi',
              elementType: 'labels',
              stylers: [{ visibility: 'off' }]
            }
          ]
        });

        // Add markers for warehouses and dealers
        LOCATION_MARKERS.forEach(location => {
          new window.google.maps.Marker({
            position: { lat: location.lat, lng: location.lng },
            map,
            icon: {
              url: location.type === 'warehouse' 
                ? 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png'
                : 'http://maps.google.com/mapfiles/ms/icons/green-dot.png',
              scaledSize: new window.google.maps.Size(32, 32)
            },
            title: location.name
          });
        });

        // Add vehicle markers
        vehicles.forEach(vehicle => {
          const marker = new window.google.maps.Marker({
            position: vehicle.location,
            map,
            icon: {
              url: 'http://maps.google.com/mapfiles/ms/icons/red-dot.png',
              scaledSize: new window.google.maps.Size(28, 28)
            },
            title: `${vehicle.id} - ${vehicle.driver}`,
            animation: vehicle.status === 'In Transit' ? window.google.maps.Animation.BOUNCE : null
          });

          // Add info window
          const infoWindow = new window.google.maps.InfoWindow({
            content: `
              <div style="padding: 8px; max-width: 200px;">
                <h4 style="margin: 0 0 8px 0; font-size: 14px;">${vehicle.id}</h4>
                <p style="margin: 4px 0; font-size: 12px;">Driver: ${vehicle.driver}</p>
                <p style="margin: 4px 0; font-size: 12px;">Status: ${vehicle.status}</p>
                <p style="margin: 4px 0; font-size: 12px;">ETA: ${vehicle.eta}</p>
              </div>
            `
          });

          marker.addListener('click', () => {
            infoWindow.open(map, marker);
            setSelectedVehicle(vehicle);
          });

          // Draw route if available
          if (vehicle.route && vehicle.route.length > 1) {
            const routePath = new window.google.maps.Polyline({
              path: vehicle.route,
              geodesic: true,
              strokeColor: vehicle.status === 'In Transit' ? '#2563eb' : '#10b981',
              strokeOpacity: 0.8,
              strokeWeight: 3
            });
            routePath.setMap(map);
          }
        });
      }
    }
  }, [mapLoaded, vehicles]);

  // Filter vehicles
  useEffect(() => {
    let filtered = vehicles;
    
    if (searchTerm) {
      filtered = filtered.filter(v => 
        v.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.driver.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.cargo.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (statusFilter !== 'All') {
      filtered = filtered.filter(v => v.status === statusFilter);
    }
    
    setFilteredVehicles(filtered);
  }, [searchTerm, statusFilter, vehicles]);

  const refreshVehicles = () => {
    setLoading(true);
    setTimeout(() => {
      // Simulate real-time updates
      setVehicles(prev => prev.map(v => ({
        ...v,
        speed: v.status === 'In Transit' ? Math.floor(Math.random() * 20) + 50 : 0,
        progress: v.status === 'In Transit' ? Math.min(v.progress + Math.random() * 2, 95) : v.progress
      })));
      setLoading(false);
    }, 1000);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'In Transit': return '#f59e0b';
      case 'Delivered': return '#10b981';
      case 'Loading': return '#06b6d4';
      default: return '#64748b';
    }
  };

  return (
    <div className="vehicle-tracker">
      {/* Header */}
      <div className="card-header">
        <div className="card-title">
          <Navigation size={20} />
          Live Vehicle Tracking
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary btn-sm" 
            onClick={refreshVehicles}
            disabled={loading}
          >
            <RefreshCw size={16} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
            Refresh
          </button>
        </div>
      </div>

      <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 380px', gap: '1.5rem' }}>
        {/* Map Section */}
        <div>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div 
              id="google-map" 
              className="map-container" 
              style={{ height: '500px', borderRadius: 0 }}
            >
              {!mapLoaded && (
                <div className="loading-container">
                  <RefreshCw className="loading-spinner" size={32} />
                  <p>Loading map...</p>
                </div>
              )}
            </div>
          </div>
          
          {/* Map Legend */}
          <div style={{ 
            display: 'flex', 
            gap: '1.5rem', 
            marginTop: '1rem',
            padding: '0.75rem',
            background: 'var(--bg-primary)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-light)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: 12, height: 12, background: '#2563eb', borderRadius: '50%' }} />
              <span style={{ fontSize: '0.85rem' }}>Active Route</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: 12, height: 12, background: '#10b981', borderRadius: '50%' }} />
              <span style={{ fontSize: '0.85rem' }}>Completed Route</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <img src="http://maps.google.com/mapfiles/ms/icons/blue-dot.png" alt="warehouse" style={{ width: 16, height: 16 }} />
              <span style={{ fontSize: '0.85rem' }}>Warehouse</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <img src="http://maps.google.com/mapfiles/ms/icons/green-dot.png" alt="dealer" style={{ width: 16, height: 16 }} />
              <span style={{ fontSize: '0.85rem' }}>Dealer</span>
            </div>
          </div>
        </div>

        {/* Vehicle List Sidebar */}
        <div>
          {/* Search & Filter */}
          <div className="card" style={{ marginBottom: '1rem' }}>
            <div className="search-input" style={{ marginBottom: '0.75rem' }}>
              <Search className="search-input-icon" size={18} />
              <input
                type="text"
                className="form-input"
                placeholder="Search vehicles..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Filter size={16} color="var(--text-muted)" />
              <select 
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ flex: 1 }}
              >
                <option value="All">All Status</option>
                <option value="In Transit">In Transit</option>
                <option value="Loading">Loading</option>
                <option value="Delivered">Delivered</option>
              </select>
            </div>
          </div>

          {/* Vehicle List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {filteredVehicles.map(vehicle => (
              <div 
                key={vehicle.id}
                className="card"
                style={{ 
                  marginBottom: 0, 
                  cursor: 'pointer',
                  borderLeft: `4px solid ${getStatusColor(vehicle.status)}`,
                  background: selectedVehicle?.id === vehicle.id ? 'var(--color-primary-soft)' : undefined
                }}
                onClick={() => setSelectedVehicle(vehicle)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{vehicle.id}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{vehicle.driver}</div>
                  </div>
                  <span 
                    className="status-badge"
                    style={{
                      background: `${getStatusColor(vehicle.status)}20`,
                      color: getStatusColor(vehicle.status),
                      fontSize: '0.7rem'
                    }}
                  >
                    {vehicle.status}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <Route size={14} color="var(--text-muted)" />
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {vehicle.distance} km • {vehicle.speed > 0 ? `${vehicle.speed} km/h` : 'Stationary'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Clock size={14} color="var(--color-primary)" />
                    <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--color-primary)' }}>
                      {vehicle.eta}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {vehicle.progress}%
                  </div>
                </div>

                {/* Progress Bar */}
                <div style={{ 
                  height: '4px', 
                  background: 'var(--bg-tertiary)', 
                  borderRadius: '2px',
                  marginTop: '0.5rem',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    height: '100%',
                    width: `${vehicle.progress}%`,
                    background: getStatusColor(vehicle.status),
                    borderRadius: '2px',
                    transition: 'width 0.5s ease'
                  }} />
                </div>

                {vehicle.alerts.length > 0 && (
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '0.25rem',
                    marginTop: '0.5rem',
                    color: 'var(--color-danger)',
                    fontSize: '0.75rem'
                  }}>
                    <AlertCircle size={12} />
                    {vehicle.alerts[0]}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Selected Vehicle Details */}
          {selectedVehicle && (
            <div className="card" style={{ marginTop: '1rem' }}>
              <div className="card-header" style={{ paddingBottom: '0.75rem' }}>
                <div className="card-title" style={{ fontSize: '1rem' }}>
                  <Truck size={16} />
                  Vehicle Details
                </div>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div className="info-item">
                  <span className="info-label">Vehicle ID</span>
                  <span className="info-value">{selectedVehicle.id}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Driver</span>
                  <span className="info-value">{selectedVehicle.driver}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Type</span>
                  <span className="info-value">{selectedVehicle.type}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Cargo</span>
                  <span className="info-value">{selectedVehicle.cargo}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Current Speed</span>
                  <span className="info-value" style={{ color: selectedVehicle.speed > 0 ? 'var(--color-success)' : 'var(--text-muted)' }}>
                    {selectedVehicle.speed > 0 ? `${selectedVehicle.speed} km/h` : 'Stationary'}
                  </span>
                </div>
                <div className="info-item">
                  <span className="info-label">Distance Remaining</span>
                  <span className="info-value">
                    {Math.round(selectedVehicle.distance * (1 - selectedVehicle.progress / 100))} km
                  </span>
                </div>
              </div>

              <button className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
                View Full Route
              </button>
            </div>
          )}

          {/* Traffic Alerts */}
          <div className="card" style={{ marginTop: '1rem', background: 'var(--color-warning-soft)' }}>
            <div className="card-header" style={{ borderBottom: 'none', paddingBottom: 0, marginBottom: '0.5rem' }}>
              <div className="card-title" style={{ fontSize: '0.95rem', color: 'var(--color-warning)' }}>
                <TrafficCone size={16} />
                Traffic Alerts
              </div>
            </div>
            <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <li>Heavy traffic on NH-544 near Salem</li>
              <li>Construction delay on Bangalore-Coimbatore route</li>
              <li>Weather advisory: Light rain expected in Madurai</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
