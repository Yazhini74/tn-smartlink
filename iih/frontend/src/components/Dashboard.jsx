import React, { useState, useEffect } from 'react';
import { 
  Package, 
  Truck, 
  AlertTriangle, 
  TrendingUp, 
  Clock, 
  MapPin,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Zap,
  CheckCircle
} from 'lucide-react';
import { inventoryAPI, routeAPI, predictionAPI } from '../services/api';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalInventory: 0,
    activeShipments: 0,
    pendingAlerts: 0,
    onTimeDeliveries: 0,
    avgDeliveryTime: 0,
    totalDistance: 0
  });
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [activeRoutes, setActiveRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      const [inventoryRes, shortageRes, warehouseRes] = await Promise.all([
        inventoryAPI.getAllInventory(),
        inventoryAPI.getShortageAlerts(),
        routeAPI.getAllWarehouses()
      ]);

      const inventory = inventoryRes.data;
      const shortages = shortageRes.data;
      
      setStats({
        totalInventory: inventory.length,
        activeShipments: Math.floor(Math.random() * 20) + 15,
        pendingAlerts: shortages.length,
        onTimeDeliveries: Math.floor(Math.random() * 10) + 85,
        avgDeliveryTime: (Math.random() * 2 + 1.5).toFixed(1),
        totalDistance: (Math.random() * 500 + 1200).toFixed(0)
      });

      setRecentAlerts(shortages.slice(0, 5));
      
      const mockRoutes = [
        { id: 'RT-001', from: 'Warehouse A', to: 'Dealer Coimbatore', status: 'In Transit', eta: '2h 15m', progress: 65 },
        { id: 'RT-002', from: 'Warehouse B', to: 'Dealer Madurai', status: 'Loading', eta: '4h 30m', progress: 20 },
        { id: 'RT-003', from: 'Warehouse C', to: 'Dealer Bangalore', status: 'Delivered', eta: 'Completed', progress: 100 },
      ];
      setActiveRoutes(mockRoutes);
      
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="card">
        <div className="loading-container">
          <RefreshCw className="loading-spinner" size={32} />
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Header */}
      <div className="card-header" style={{ marginBottom: '1.5rem' }}>
        <div>
          <div className="card-title">
            <Activity size={20} />
            Dashboard Overview
          </div>
          <div className="card-subtitle">
            Last updated: {lastUpdated.toLocaleTimeString()}
          </div>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={fetchDashboardData}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card info">
          <div className="stat-value">{stats.totalInventory}</div>
          <div className="stat-label">Total Inventory Items</div>
          <div className="stat-change positive">
            <ArrowUpRight size={14} style={{ display: 'inline' }} />
            +5.2% from last week
          </div>
        </div>
        
        <div className="stat-card success">
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.activeShipments}</div>
          <div className="stat-label">Active Shipments</div>
          <div className="stat-change positive">
            <ArrowUpRight size={14} style={{ display: 'inline' }} />
            +3 from yesterday
          </div>
        </div>
        
        <div className="stat-card critical">
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{stats.pendingAlerts}</div>
          <div className="stat-label">Critical Alerts</div>
          <div className="stat-change negative">
            <ArrowDownRight size={14} style={{ display: 'inline' }} />
            Requires attention
          </div>
        </div>
        
        <div className="stat-card warning">
          <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{stats.onTimeDeliveries}%</div>
          <div className="stat-label">On-Time Delivery Rate</div>
          <div className="stat-change positive">
            <ArrowUpRight size={14} style={{ display: 'inline' }} />
            +2.1% improvement
          </div>
        </div>
      </div>

      {/* Main Dashboard Grid */}
      <div className="dashboard-grid" style={{ gridTemplateColumns: '2fr 1fr' }}>
        {/* Left Column - Charts & Routes */}
        <div>
          {/* Active Routes */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <Truck size={18} />
                Active Routes
              </div>
              <button className="btn btn-primary btn-sm">View All Routes</button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {activeRoutes.map((route) => (
                <div key={route.id} className="route-card" style={{ marginBottom: 0 }}>
                  <div className="route-header">
                    <div className="route-path">
                      <MapPin size={16} color="var(--color-primary)" />
                      <span>{route.from}</span>
                      <span style={{ color: 'var(--text-muted)' }}>→</span>
                      <span>{route.to}</span>
                    </div>
                    <span className={`status-badge ${route.status === 'Delivered' ? 'status-normal' : route.status === 'In Transit' ? 'status-warning' : 'status-low'}`}>
                      {route.status}
                    </span>
                  </div>
                  
                  <div style={{ marginTop: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Progress</span>
                      <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>{route.progress}%</span>
                    </div>
                    <div style={{ 
                      height: '6px', 
                      background: 'var(--bg-tertiary)', 
                      borderRadius: '3px',
                      overflow: 'hidden'
                    }}>
                      <div style={{
                        height: '100%',
                        width: `${route.progress}%`,
                        background: route.progress === 100 ? 'var(--color-success)' : 'var(--color-primary)',
                        borderRadius: '3px',
                        transition: 'width 0.5s ease'
                      }} />
                    </div>
                  </div>
                  
                  <div className="route-details" style={{ marginTop: '0.75rem' }}>
                    <div className="route-detail">
                      <div className="route-detail-label">Route ID</div>
                      <div className="route-detail-value" style={{ fontSize: '0.9rem' }}>{route.id}</div>
                    </div>
                    <div className="route-detail">
                      <div className="route-detail-label">Status</div>
                      <div className="route-detail-value" style={{ fontSize: '0.9rem' }}>{route.status}</div>
                    </div>
                    <div className="route-detail">
                      <div className="route-detail-label">ETA</div>
                      <div className="route-detail-value" style={{ fontSize: '0.9rem', color: 'var(--color-primary)' }}>{route.eta}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Performance Chart Placeholder */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <TrendingUp size={18} />
                Delivery Performance
              </div>
              <select className="form-select" style={{ width: 'auto' }}>
                <option>Last 7 Days</option>
                <option>Last 30 Days</option>
                <option>Last 90 Days</option>
              </select>
            </div>
            <div className="chart-container" style={{ height: '250px' }}>
              <div style={{ textAlign: 'center' }}>
                <TrendingUp size={48} color="var(--color-primary)" opacity={0.3} />
                <p style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>
                  Performance analytics chart will appear here
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Alerts & Quick Stats */}
        <div>
          {/* Recent Alerts */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <AlertTriangle size={18} />
                Recent Alerts
              </div>
              <span className="status-badge status-critical">{recentAlerts.length} Active</span>
            </div>
            
            {recentAlerts.length === 0 ? (
              <div className="empty-state" style={{ padding: '2rem' }}>
                <CheckCircle size={40} style={{ color: 'var(--color-success)', marginBottom: '0.5rem' }} />
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  No critical alerts at this time
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {recentAlerts.slice(0, 4).map((alert, idx) => (
                  <div 
                    key={idx} 
                    style={{
                      padding: '0.875rem',
                      background: 'var(--color-danger-soft)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid rgba(239, 68, 68, 0.2)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <AlertTriangle size={14} color="var(--color-danger)" />
                      <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                        {alert.part_name}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                      {alert.warehouse} • Stock: {alert.current_stock}/{alert.predicted_demand}
                    </p>
                  </div>
                ))}
              </div>
            )}
            
            {recentAlerts.length > 0 && (
              <button className="btn btn-secondary" style={{ width: '100%', marginTop: '1rem' }}>
                View All Alerts
              </button>
            )}
          </div>

          {/* Quick Stats */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <Clock size={18} />
                Quick Stats
              </div>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="info-item">
                <span className="info-label">Avg. Delivery Time</span>
                <span className="info-value" style={{ color: 'var(--color-primary)' }}>
                  {stats.avgDeliveryTime} hrs
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Total Distance (Today)</span>
                <span className="info-value" style={{ color: 'var(--color-primary)' }}>
                  {stats.totalDistance} km
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Warehouses Active</span>
                <span className="info-value" style={{ color: 'var(--color-success)' }}>
                  5/5 Online
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Fleet Utilization</span>
                <span className="info-value" style={{ color: 'var(--color-warning)' }}>
                  78%
                </span>
              </div>
            </div>
          </div>

          {/* AI Insights */}
          <div className="card" style={{ background: 'linear-gradient(135deg, var(--color-primary-soft) 0%, var(--bg-primary) 100%)' }}>
            <div className="card-header">
              <div className="card-title">
                <Zap size={18} color="var(--color-primary)" />
                AI Insights
              </div>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Based on current data patterns:
            </p>
            <ul style={{ 
              fontSize: '0.85rem', 
              color: 'var(--text-primary)', 
              paddingLeft: '1.25rem',
              margin: 0,
              lineHeight: 1.8
            }}>
              <li>Demand spike expected in Coimbatore region tomorrow</li>
              <li>Route optimization could save 12% on fuel costs</li>
              <li>3 vehicles due for maintenance scheduling</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
