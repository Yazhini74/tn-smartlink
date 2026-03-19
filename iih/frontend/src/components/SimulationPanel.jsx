import React, { useState } from 'react';
import { Beaker, Car, TrendingUp, Play, AlertTriangle, CheckCircle } from 'lucide-react';
import { simulationAPI } from '../services/api';
import HardwareSlider from './HardwareSlider';

export default function SimulationPanel() {
  const [activeTab, setActiveTab] = useState('traffic');

  const [formData, setFormData] = useState({
    distance_km: 500,
    current_stock: 120,
    predicted_demand: 200,
    lead_time_days: 3,
  });

  const [trafficIncrease, setTrafficIncrease] = useState(20);
  const [demandIncrease, setDemandIncrease] = useState(20);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: parseInt(value)
    }));
  };

  const handleSimulateTraffic = async () => {
    try {
      setLoading(true);
      const payload = {
        ...formData,
        traffic_increase_percent: trafficIncrease
      };
      const response = await simulationAPI.simulateTraffic(payload);
      setResult({ type: 'traffic', data: response.data });
      setError(null);
    } catch (err) {
      setError('Failed to simulate traffic');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateDemand = async () => {
    try {
      setLoading(true);
      const payload = {
        ...formData,
        demand_increase_percent: demandIncrease
      };
      const response = await simulationAPI.simulateDemand(payload);
      setResult({ type: 'demand', data: response.data });
      setError(null);
    } catch (err) {
      setError('Failed to simulate demand');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (risk) => {
    return risk === 'High' ? '#ff3b30' : '#34c759';
  };

  const getRiskBadge = (risk) => {
    return risk === 'High' ? 'status-critical' : 'status-normal';
  };

  const renderTrafficSimulation = () => {
    if (!result || result.type !== 'traffic') return null;
    const data = result.data;

    return (
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Car className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem' }} />
            Traffic Impact Analysis
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '2rem', alignItems: 'start' }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title">Baseline</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Distance:</span>
                <strong>{data.baseline.distance_km} km</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Delay Risk:</span>
                <span className={`status-badge ${getRiskBadge(data.baseline.delay_risk)}`}>
                  {data.baseline.delay_risk}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Confidence:</span>
                <strong>{data.baseline.confidence}%</strong>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}>
            →
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">With {data.traffic_increase_percent}% Traffic</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Distance:</span>
                <strong>{data.with_traffic.distance_km} km</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Delay Risk:</span>
                <span className={`status-badge ${getRiskBadge(data.with_traffic.delay_risk)}`}>
                  {data.with_traffic.delay_risk}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Confidence:</span>
                <strong>{data.with_traffic.confidence}%</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ marginTop: '1rem' }}>
          <div className="card-header">
            <div className="card-title">
              <AlertTriangle className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem' }} />
              Impact Analysis
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Risk Increased:</span>
              <span className={`status-badge ${data.impact_analysis.risk_increased ? 'status-critical' : 'status-normal'}`}>
                {data.impact_analysis.risk_increased ? 'Yes' : 'No'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Confidence Change:</span>
              <strong style={{ color: data.impact_analysis.confidence_change > 0 ? '#ff3b30' : '#34c759' }}>
                {data.impact_analysis.confidence_change > 0 ? '+' : ''}{data.impact_analysis.confidence_change}%
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Severity:</span>
              <span className={`status-badge ${data.impact_analysis.severity === 'High' ? 'status-critical' : 'status-warning'}`}>
                {data.impact_analysis.severity}
              </span>
            </div>
            <div className="card" style={{ backgroundColor: 'rgba(0, 212, 255, 0.1)', border: '1px solid rgba(0, 212, 255, 0.3)' }}>
              <div style={{ color: 'var(--accent-primary)', fontWeight: '500' }}>
                <CheckCircle className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem', width: '16px', height: '16px' }} />
                Recommendation
              </div>
              <p style={{ marginTop: '0.5rem', marginBottom: 0, color: 'var(--text-primary)' }}>
                {data.recommendation}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderDemandSimulation = () => {
    if (!result || result.type !== 'demand') return null;
    const data = result.data;

    return (
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <TrendingUp className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem' }} />
            Demand Impact Analysis
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '2rem', alignItems: 'start' }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title">Baseline</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Demand:</span>
                <strong>{data.baseline.predicted_demand} units</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Stock Coverage:</span>
                <strong>{data.baseline.stock_coverage_days} days</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Delay Risk:</span>
                <span className={`status-badge ${getRiskBadge(data.baseline.delay_risk)}`}>
                  {data.baseline.delay_risk}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}>
            →
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">With {data.demand_increase_percent}% Demand</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Demand:</span>
                <strong>{data.with_demand.predicted_demand} units</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Stock Coverage:</span>
                <strong>{data.with_demand.stock_coverage_days} days</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Delay Risk:</span>
                <span className={`status-badge ${getRiskBadge(data.with_demand.delay_risk)}`}>
                  {data.with_demand.delay_risk}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ marginTop: '1rem' }}>
          <div className="card-header">
            <div className="card-title">
              <AlertTriangle className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem' }} />
              Impact Analysis
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Risk Increased:</span>
              <span className={`status-badge ${data.impact_analysis.risk_increased ? 'status-critical' : 'status-normal'}`}>
                {data.impact_analysis.risk_increased ? 'Yes' : 'No'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Coverage Change:</span>
              <strong style={{ color: data.impact_analysis.coverage_change < 0 ? '#ff3b30' : '#34c759' }}>
                {data.impact_analysis.coverage_change} days
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Severity:</span>
              <span className={`status-badge ${data.impact_analysis.severity === 'High' ? 'status-critical' : 'status-warning'}`}>
                {data.impact_analysis.severity}
              </span>
            </div>
            <div className="card" style={{ backgroundColor: 'rgba(0, 255, 136, 0.1)', border: '1px solid rgba(0, 255, 136, 0.3)' }}>
              <div style={{ color: 'var(--accent-secondary)', fontWeight: '500' }}>
                <CheckCircle className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem', width: '16px', height: '16px' }} />
                Recommendation
              </div>
              <p style={{ marginTop: '0.5rem', marginBottom: 0, color: 'var(--text-primary)' }}>
                {data.recommendation}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="simulation-container">
      <div className="card-header">
        <div className="card-title">
          <Beaker className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem' }} />
          Simulation Panel
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title">Base Parameters</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Distance (km)
            </label>
            <input
              type="number"
              name="distance_km"
              value={formData.distance_km}
              onChange={handleInputChange}
              className="form-input"
              style={{
                width: '100%',
                padding: '0.75rem',
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--border-primary)',
                borderRadius: '8px',
                color: 'var(--text-primary)',
                fontSize: '0.9rem'
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Current Stock
            </label>
            <input
              type="number"
              name="current_stock"
              value={formData.current_stock}
              onChange={handleInputChange}
              className="form-input"
              style={{
                width: '100%',
                padding: '0.75rem',
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--border-primary)',
                borderRadius: '8px',
                color: 'var(--text-primary)',
                fontSize: '0.9rem'
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Predicted Demand
            </label>
            <input
              type="number"
              name="predicted_demand"
              value={formData.predicted_demand}
              onChange={handleInputChange}
              className="form-input"
              style={{
                width: '100%',
                padding: '0.75rem',
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--border-primary)',
                borderRadius: '8px',
                color: 'var(--text-primary)',
                fontSize: '0.9rem'
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Lead Time (days)
            </label>
            <input
              type="number"
              name="lead_time_days"
              value={formData.lead_time_days}
              onChange={handleInputChange}
              className="form-input"
              style={{
                width: '100%',
                padding: '0.75rem',
                backgroundColor: 'var(--bg-tertiary)',
                border: '1px solid var(--border-primary)',
                borderRadius: '8px',
                color: 'var(--text-primary)',
                fontSize: '0.9rem'
              }}
            />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <div className="card-header">
          <div className="card-title">Simulation Type</div>
        </div>
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
          <button
            className={`btn ${activeTab === 'traffic' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('traffic')}
          >
            <Car className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem', width: '16px', height: '16px' }} />
            Traffic
          </button>
          <button
            className={`btn ${activeTab === 'demand' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('demand')}
          >
            <TrendingUp className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem', width: '16px', height: '16px' }} />
            Demand
          </button>
        </div>

        {activeTab === 'traffic' && (
          <div>
            <HardwareSlider
              value={trafficIncrease}
              onChange={setTrafficIncrease}
              min={0}
              max={100}
              label="Traffic Increase"
              unit="%"
              color="#00d4ff"
            />
            <button
              className="btn btn-primary"
              onClick={handleSimulateTraffic}
              disabled={loading}
              style={{ marginTop: '2rem', width: '100%' }}
            >
              <Play className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem', width: '16px', height: '16px' }} />
              {loading ? 'Simulating...' : 'Run Traffic Simulation'}
            </button>
          </div>
        )}

        {activeTab === 'demand' && (
          <div>
            <HardwareSlider
              value={demandIncrease}
              onChange={setDemandIncrease}
              min={0}
              max={100}
              label="Demand Increase"
              unit="%"
              color="#00ff88"
            />
            <button
              className="btn btn-primary"
              onClick={handleSimulateDemand}
              disabled={loading}
              style={{ marginTop: '2rem', width: '100%' }}
            >
              <Play className="nav-icon" style={{ display: 'inline-block', marginRight: '0.5rem', width: '16px', height: '16px' }} />
              {loading ? 'Simulating...' : 'Run Demand Simulation'}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="card" style={{ marginTop: '1rem', backgroundColor: 'rgba(255, 59, 48, 0.1)', border: '1px solid rgba(255, 59, 48, 0.3)' }}>
          <div style={{ color: '#ff3b30', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle className="nav-icon" style={{ width: '16px', height: '16px' }} />
            {error}
          </div>
        </div>
      )}

      {result && (
        <div style={{ marginTop: '2rem' }}>
          {renderTrafficSimulation()}
          {renderDemandSimulation()}
        </div>
      )}
    </div>
  );
}
