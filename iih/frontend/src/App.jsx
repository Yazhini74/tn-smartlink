import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  AlertTriangle, 
  Zap, 
  Truck, 
  Package,
  MapPin,
  User,
  Bell,
  Settings,
  LogOut,
  ChevronDown,
  X
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import InventoryTable from './components/InventoryTable';
import AlertPanel from './components/AlertPanel';
import PredictionResult from './components/PredictionResult';
import RouteOptimizer from './components/RouteOptimizer';
import VehicleTracker from './components/VehicleTracker';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [apiStatus, setApiStatus] = useState('online');
  const [notificationCount, setNotificationCount] = useState(3);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const notificationRef = useRef(null);
  const userMenuRef = useRef(null);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'alerts', label: 'Alerts', icon: AlertTriangle },
    { id: 'vehicles', label: 'Vehicles', icon: Truck },
    { id: 'routes', label: 'Routes', icon: MapPin },
    { id: 'predict', label: 'Predictions', icon: Zap },
  ];

  useEffect(() => {
    const checkApiStatus = async () => {
      try {
        const response = await fetch('http://localhost:8000/');
        setApiStatus(response.ok ? 'online' : 'offline');
      } catch (err) {
        setApiStatus('offline');
      }
    };

    checkApiStatus();
    const interval = setInterval(checkApiStatus, 10000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'inventory':
        return <InventoryTable />;
      case 'alerts':
        return <AlertPanel />;
      case 'vehicles':
        return <VehicleTracker />;
      case 'routes':
        return <RouteOptimizer />;
      case 'predict':
        return <PredictionResult />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <div className="logo-section">
            <h1>TN SmartLink</h1>
            <p>AI-Powered Logistics Platform</p>
          </div>
          <div className="header-actions">
            {/* API Status */}
            <div className={`api-status ${apiStatus}`}>
              <div className={`status-indicator ${apiStatus}`}></div>
              <span>API {apiStatus === 'online' ? 'Connected' : 'Disconnected'}</span>
            </div>

            {/* Notifications Dropdown */}
            <div ref={notificationRef} style={{ position: 'relative' }}>
              <button 
                className="btn btn-secondary btn-sm" 
                onClick={() => setShowNotifications(!showNotifications)}
                style={{ position: 'relative' }}
              >
                <Bell size={18} />
                {notificationCount > 0 && (
                  <span className="notification-badge">{notificationCount}</span>
                )}
              </button>
              
              {showNotifications && (
                <div className="dropdown-menu" style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  right: 0,
                  width: '320px',
                  background: 'var(--glass-bg)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: 'var(--radius-lg)',
                  boxShadow: 'var(--glass-shadow)',
                  zIndex: 1000,
                  padding: '1rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border-light)' }}>
                    <span style={{ fontWeight: 600 }}>Notifications</span>
                    <button 
                      className="btn btn-sm" 
                      style={{ padding: '0.25rem' }}
                      onClick={() => setShowNotifications(false)}
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div className="notification-item" style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <AlertTriangle size={16} color="var(--color-warning)" />
                        <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>Low Stock Alert</span>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Part ORD-001 is below reorder level</p>
                    </div>
                    <div className="notification-item" style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <Truck size={16} color="var(--color-primary)" />
                        <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>Shipment Delayed</span>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Vehicle VH-002 running 30 min behind</p>
                    </div>
                    <div className="notification-item" style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <Zap size={16} color="var(--color-success)" />
                        <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>Route Optimized</span>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>New optimal route calculated for Dealer_Coimbatore</p>
                    </div>
                  </div>
                  <button 
                    className="btn btn-primary btn-sm" 
                    style={{ width: '100%', marginTop: '1rem' }}
                    onClick={() => { setNotificationCount(0); setShowNotifications(false); }}
                  >
                    Mark all as read
                  </button>
                </div>
              )}
            </div>

            {/* User Menu Dropdown */}
            <div ref={userMenuRef} style={{ position: 'relative' }}>
              <div 
                className="user-info"
                onClick={() => setShowUserMenu(!showUserMenu)}
                style={{ cursor: 'pointer' }}
              >
                <div className="user-avatar">MK</div>
                <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)' }}>Maanickam</span>
                <ChevronDown size={16} color="var(--text-muted)" style={{ transform: showUserMenu ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
              </div>
              
              {showUserMenu && (
                <div className="dropdown-menu" style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  right: 0,
                  width: '200px',
                  background: 'var(--glass-bg)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: 'var(--radius-lg)',
                  boxShadow: 'var(--glass-shadow)',
                  zIndex: 1000,
                  padding: '0.5rem'
                }}>
                  <button className="dropdown-item" style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.75rem',
                    width: '100%',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    borderRadius: 'var(--radius-md)',
                    transition: 'background 0.2s'
                  }}>
                    <User size={16} />
                    <span>Profile</span>
                  </button>
                  <button className="dropdown-item" style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.75rem',
                    width: '100%',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    borderRadius: 'var(--radius-md)',
                    transition: 'background 0.2s'
                  }}>
                    <Settings size={16} />
                    <span>Settings</span>
                  </button>
                  <div style={{ height: '1px', background: 'var(--border-light)', margin: '0.5rem 0' }}></div>
                  <button className="dropdown-item" style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.75rem',
                    width: '100%',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--color-danger)',
                    cursor: 'pointer',
                    borderRadius: 'var(--radius-md)',
                    transition: 'background 0.2s'
                  }}>
                    <LogOut size={16} />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-btn ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon className="nav-icon" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <p>SmartLink v2.0</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="app-main">
        <div className="tab-content">
          {renderContent()}
        </div>
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <p>TN SmartLink | AI-Powered Logistics Optimization</p>
      </footer>
    </div>
  );
}

export default App;
