import React, { useState, useEffect } from 'react';
import { AlertTriangle, Package, TrendingUp, RefreshCw, CheckCircle } from 'lucide-react';
import { inventoryAPI } from '../services/api';

export default function AlertPanel() {
  const [shortages, setShortages] = useState([]);
  const [overstock, setOverstock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('shortages');

  useEffect(() => {
    fetchAlerts();
    // Refresh every 30 seconds
    const interval = setInterval(fetchAlerts, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const [shortageRes, overstockRes] = await Promise.all([
        inventoryAPI.getShortageAlerts(),
        inventoryAPI.getOverstockAlerts()
      ]);
      setShortages(shortageRes.data);
      setOverstock(overstockRes.data);
    } catch (err) {
      console.error('Error fetching alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  const renderShortageAlerts = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {shortages.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem', backgroundColor: 'var(--color-success-soft)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
          <CheckCircle size={48} style={{ color: 'var(--color-success)', marginBottom: '1rem' }} />
          <h3 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem' }}>No Shortage Alerts</h3>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>All inventory levels are optimal</p>
        </div>
      ) : (
        shortages.map(item => (
          <div key={item.order_id} className="card" style={{ borderLeft: '4px solid #ff3b30', backgroundColor: 'rgba(255, 59, 48, 0.05)' }}>
            <div className="card-header">
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle className="nav-icon" style={{ color: '#ff3b30' }} />
                {item.part_name}
              </div>
              <span className="status-badge status-critical">Critical</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Warehouse</span>
                <p style={{ margin: '0.25rem 0 0 0', fontWeight: '500' }}>{item.warehouse}</p>
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Order ID</span>
                <p style={{ margin: '0.25rem 0 0 0', fontWeight: '500' }}>{item.order_id}</p>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Current Stock</span>
                <p style={{ margin: '0.25rem 0 0 0', color: '#ff3b30', fontWeight: '600' }}>{item.current_stock}</p>
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Predicted Demand</span>
                <p style={{ margin: '0.25rem 0 0 0', fontWeight: '600' }}>{item.predicted_demand}</p>
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Shortage</span>
                <p style={{ margin: '0.25rem 0 0 0', color: '#ff3b30', fontWeight: '600' }}>
                  {item.predicted_demand - item.current_stock}
                </p>
              </div>
            </div>
            <div className="card" style={{ backgroundColor: 'rgba(255, 59, 48, 0.1)', border: '1px solid rgba(255, 59, 48, 0.3)' }}>
              <div style={{ color: '#ff3b30', fontWeight: '500', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Package className="nav-icon" style={{ width: '16px', height: '16px' }} />
                Suggested Action
              </div>
              <p style={{ margin: 0, color: 'var(--text-primary)' }}>
                Reorder <strong>{item.suggested_reorder}</strong> units immediately to avoid stockout
              </p>
            </div>
          </div>
        ))
      )}
    </div>
  );

  const renderOverstockAlerts = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {overstock.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem', backgroundColor: 'var(--color-success-soft)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
          <CheckCircle size={48} style={{ color: 'var(--color-success)', marginBottom: '1rem' }} />
          <h3 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem' }}>No Overstock Alerts</h3>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Inventory levels are balanced</p>
        </div>
      ) : (
        overstock.map(item => (
          <div key={item.order_id} className="card" style={{ borderLeft: '4px solid #ff9500', backgroundColor: 'rgba(255, 149, 0, 0.05)' }}>
            <div className="card-header">
              <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <TrendingUp className="nav-icon" style={{ color: '#ff9500' }} />
                {item.part_name}
              </div>
              <span className="status-badge status-warning">Warning</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Warehouse</span>
                <p style={{ margin: '0.25rem 0 0 0', fontWeight: '500' }}>{item.warehouse}</p>
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Order ID</span>
                <p style={{ margin: '0.25rem 0 0 0', fontWeight: '500' }}>{item.order_id}</p>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Current Stock</span>
                <p style={{ margin: '0.25rem 0 0 0', color: '#ff9500', fontWeight: '600' }}>{item.current_stock}</p>
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Optimal Level</span>
                <p style={{ margin: '0.25rem 0 0 0', fontWeight: '600' }}>{item.optimal_level}</p>
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Excess</span>
                <p style={{ margin: '0.25rem 0 0 0', color: '#ff9500', fontWeight: '600' }}>
                  {item.current_stock - item.optimal_level}
                </p>
              </div>
            </div>
            <div className="card" style={{ backgroundColor: 'rgba(255, 149, 0, 0.1)', border: '1px solid rgba(255, 149, 0, 0.3)' }}>
              <div style={{ color: '#ff9500', fontWeight: '500', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Package className="nav-icon" style={{ width: '16px', height: '16px' }} />
                Suggested Action
              </div>
              <p style={{ margin: 0, color: 'var(--text-primary)' }}>
                Reduce inventory by <strong>{item.excess_quantity}</strong> units to optimize storage costs
              </p>
            </div>
          </div>
        ))
      )}
    </div>
  );

  if (loading) return (
    <div className="card">
      <div className="card-header">
        <div className="card-title">
          <AlertTriangle className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem' }} />
          Alert Panel
        </div>
      </div>
      <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
        <RefreshCw className="nav-icon" style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }} />
        <p>Loading alerts...</p>
      </div>
    </div>
  );

  return (
    <div className="alert-container">
      <div className="card-header">
        <div className="card-title">
          <AlertTriangle className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem' }} />
          Alert Panel
        </div>
        <button className="btn btn-secondary" onClick={fetchAlerts}>
          <RefreshCw className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem', width: '16px', height: '16px' }} />
          Refresh
        </button>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--border-primary)', paddingBottom: '1rem' }}>
          <button
            className={`btn ${activeTab === 'shortages' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('shortages')}
          >
            <AlertTriangle className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem', width: '16px', height: '16px' }} />
            Shortages ({shortages.length})
          </button>
          <button
            className={`btn ${activeTab === 'overstock' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('overstock')}
          >
            <TrendingUp className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem', width: '16px', height: '16px' }} />
            Overstock ({overstock.length})
          </button>
        </div>

        <div style={{ marginTop: '1rem' }}>
          {activeTab === 'shortages' && renderShortageAlerts()}
          {activeTab === 'overstock' && renderOverstockAlerts()}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        <div className="card">
          <div className="card-header">
            <div className="card-title">Total Alerts</div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: '600', color: 'var(--text-primary)' }}>
            {shortages.length + overstock.length}
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <div className="card-title" style={{ color: '#ff3b30' }}>Critical</div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: '600', color: '#ff3b30' }}>
            {shortages.length}
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <div className="card-title" style={{ color: '#ff9500' }}>Warning</div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: '600', color: '#ff9500' }}>
            {overstock.length}
          </div>
        </div>
      </div>
    </div>
  );
}
