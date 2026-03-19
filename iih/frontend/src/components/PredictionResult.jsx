import React, { useState } from 'react';
import { 
  Zap, 
  Play, 
  AlertTriangle, 
  CheckCircle, 
  TrendingUp, 
  Brain,
  Loader2,
  RefreshCw,
  AlertCircle,
  Info
} from 'lucide-react';
import { predictionAPI } from '../services/api';

export default function PredictionResult() {
  const [formData, setFormData] = useState({
    distance_km: 500,
    current_stock: 120,
    predicted_demand: 200,
    lead_time_days: 3,
  });

  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [predictionHistory, setPredictionHistory] = useState([]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: parseInt(value) || 0
    }));
  };

  const handlePredict = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const response = await predictionAPI.predictDelay(formData);
      const newPrediction = response.data.prediction;
      setPrediction(newPrediction);
      
      // Add to history
      setPredictionHistory(prev => [{
        ...newPrediction,
        timestamp: new Date().toLocaleTimeString(),
        inputs: { ...formData }
      }, ...prev].slice(0, 5));
    } catch (err) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to get prediction';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const resetPrediction = () => {
    setPrediction(null);
    setError(null);
  };

  const getRiskColor = (risk) => {
    switch (risk) {
      case 'High': return 'var(--color-danger)';
      case 'Medium': return 'var(--color-warning)';
      case 'Low': return 'var(--color-success)';
      default: return 'var(--text-secondary)';
    }
  };

  const getRiskBadge = (risk) => {
    switch (risk) {
      case 'High': return 'status-critical';
      case 'Medium': return 'status-warning';
      case 'Low': return 'status-normal';
      default: return 'status-low';
    }
  };

  const getRiskIcon = (risk) => {
    switch (risk) {
      case 'High': return AlertTriangle;
      case 'Medium': return AlertCircle;
      case 'Low': return CheckCircle;
      default: return Info;
    }
  };

  return (
    <div className="prediction-container">
      {/* Header */}
      <div className="card-header">
        <div className="card-title">
          <Brain size={20} />
          ML Delay Risk Prediction
        </div>
        {prediction && (
          <button className="btn btn-secondary btn-sm" onClick={resetPrediction}>
            <RefreshCw size={16} />
            New Prediction
          </button>
        )}
      </div>

      <div className="dashboard-grid" style={{ gridTemplateColumns: prediction ? '1fr 1fr' : '1fr', gap: '1.5rem' }}>
        {/* Left Column - Input Form */}
        <div>
          <div className="card">
            <div className="card-header" style={{ paddingBottom: '0.75rem', marginBottom: '1rem' }}>
              <div className="card-title" style={{ fontSize: '1rem' }}>
                <Zap size={16} />
                Input Parameters
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Distance (km)</label>
                <input
                  type="number"
                  name="distance_km"
                  className="form-input"
                  value={formData.distance_km}
                  onChange={handleInputChange}
                  min="0"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Lead Time (days)</label>
                <input
                  type="number"
                  name="lead_time_days"
                  className="form-input"
                  value={formData.lead_time_days}
                  onChange={handleInputChange}
                  min="0"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Current Stock</label>
                <input
                  type="number"
                  name="current_stock"
                  className="form-input"
                  value={formData.current_stock}
                  onChange={handleInputChange}
                  min="0"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Predicted Demand</label>
                <input
                  type="number"
                  name="predicted_demand"
                  className="form-input"
                  value={formData.predicted_demand}
                  onChange={handleInputChange}
                  min="0"
                />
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
              onClick={handlePredict}
              disabled={loading}
              style={{ width: '100%', marginTop: '1.5rem' }}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="loading-spinner" />
                  Analyzing with AI...
                </>
              ) : (
                <>
                  <Play size={18} />
                  Predict Delay Risk
                </>
              )}
            </button>
          </div>

          {/* Prediction History */}
          {predictionHistory.length > 0 && (
            <div className="card" style={{ marginTop: '1rem' }}>
              <div className="card-header" style={{ paddingBottom: '0.75rem' }}>
                <div className="card-title" style={{ fontSize: '1rem' }}>
                  <TrendingUp size={16} />
                  Recent Predictions
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {predictionHistory.map((hist, idx) => {
                  const Icon = getRiskIcon(hist.delay_risk);
                  return (
                    <div 
                      key={idx} 
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.625rem 0.875rem',
                        background: 'var(--bg-tertiary)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: '0.85rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Icon size={14} color={getRiskColor(hist.delay_risk)} />
                        <span style={{ fontWeight: 500 }}>{hist.delay_risk} Risk</span>
                      </div>
                      <span style={{ color: 'var(--text-muted)' }}>{hist.timestamp}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Results */}
        {prediction && (
          <div>
            {/* Main Result Card */}
            <div 
              className="card" 
              style={{ 
                textAlign: 'center',
                background: `linear-gradient(135deg, ${getRiskColor(prediction.delay_risk)}10 0%, var(--bg-primary) 100%)`,
                border: `1px solid ${getRiskColor(prediction.delay_risk)}30`
              }}
            >
              <div style={{ marginBottom: '1.5rem' }}>
                {(() => {
                  const Icon = getRiskIcon(prediction.delay_risk);
                  return (
                    <div style={{
                      width: '80px',
                      height: '80px',
                      borderRadius: '50%',
                      background: `${getRiskColor(prediction.delay_risk)}20`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto'
                    }}>
                      <Icon size={40} color={getRiskColor(prediction.delay_risk)} />
                    </div>
                  );
                })()}
              </div>
              
              <h3 style={{ 
                color: 'var(--text-primary)', 
                marginBottom: '0.75rem',
                fontSize: '1.5rem'
              }}>
                {prediction.delay_risk} Delay Risk
              </h3>
              
              <span className={`status-badge ${getRiskBadge(prediction.delay_risk)}`} style={{ fontSize: '0.85rem' }}>
                {prediction.confidence}% Confidence
              </span>

              <p style={{ 
                marginTop: '1rem', 
                fontSize: '0.9rem', 
                color: 'var(--text-secondary)',
                lineHeight: 1.5
              }}>
                {prediction.delay_risk === 'High' 
                  ? 'Immediate action recommended. Consider expedited shipping or alternative routes.'
                  : prediction.delay_risk === 'Medium'
                  ? 'Monitor closely. Have backup plans ready in case of delays.'
                  : 'Low risk detected. Standard procedures should be sufficient.'
                }
              </p>
            </div>

            {/* Probability Breakdown */}
            <div className="card" style={{ marginTop: '1rem' }}>
              <div className="card-header" style={{ paddingBottom: '0.75rem' }}>
                <div className="card-title" style={{ fontSize: '1rem' }}>
                  <Info size={16} />
                  Probability Analysis
                </div>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* High Risk Bar */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>High Risk</span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-danger)' }}>
                      {prediction.probability_high_risk}%
                    </span>
                  </div>
                  <div style={{ 
                    height: '8px', 
                    background: 'var(--bg-tertiary)', 
                    borderRadius: '4px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      height: '100%',
                      width: `${prediction.probability_high_risk}%`,
                      background: 'var(--color-danger)',
                      borderRadius: '4px',
                      transition: 'width 0.5s ease'
                    }} />
                  </div>
                </div>

                {/* Low Risk Bar */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Low Risk</span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-success)' }}>
                      {prediction.probability_low_risk}%
                    </span>
                  </div>
                  <div style={{ 
                    height: '8px', 
                    background: 'var(--bg-tertiary)', 
                    borderRadius: '4px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      height: '100%',
                      width: `${prediction.probability_low_risk}%`,
                      background: 'var(--color-success)',
                      borderRadius: '4px',
                      transition: 'width 0.5s ease'
                    }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Model Info */}
            <div className="card" style={{ marginTop: '1rem', background: 'var(--color-info-soft)' }}>
              <div className="card-header" style={{ borderBottom: 'none', paddingBottom: 0, marginBottom: '0.5rem' }}>
                <div className="card-title" style={{ fontSize: '0.95rem', color: 'var(--color-info)' }}>
                  <Brain size={16} />
                  Model Information
                </div>
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                <p style={{ margin: '0 0 0.5rem 0' }}>
                  Prediction based on historical delivery data and current logistics patterns.
                </p>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <span>Model: Random Forest v2.1</span>
                  <span>Accuracy: 94.2%</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
