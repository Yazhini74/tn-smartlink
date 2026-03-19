/**
 * API Service - Centralized API calls with Axios
 * All backend API endpoints are called through this service
 */

import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

// Create axios instance with base URL
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Inventory APIs
export const inventoryAPI = {
  getAllInventory: () => apiClient.get('/inventory/'),
  getOrderInventory: (orderId) => apiClient.get(`/inventory/${orderId}`),
  analyzeStatus: (data) => apiClient.post('/inventory/status', data),
  getShortageAlerts: () => apiClient.get('/inventory/alerts/shortages'),
  getOverstockAlerts: () => apiClient.get('/inventory/alerts/overstock'),
};

// Prediction APIs
export const predictionAPI = {
  predictDelay: (data) => apiClient.post('/predict/', data),
  predictOrderDelay: (orderId) => apiClient.get(`/predict/${orderId}`),
  getModelInfo: () => apiClient.get('/predict/model/info'),
  batchPredict: (data) => apiClient.post('/predict/batch', data),
};

// Route Optimization APIs
export const routeAPI = {
  getOptimalRoute: (orderId) => apiClient.get(`/route/optimal/${orderId}`),
  optimizeRoute: (data) => apiClient.post('/route/optimize', data),
  getBestWarehouse: (dealer) => apiClient.get(`/route/warehouse/${dealer}`),
  getAllWarehouses: () => apiClient.get('/route/all-warehouses'),
};

// Simulation APIs
export const simulationAPI = {
  runScenario: (data) => apiClient.post('/simulate/scenario', data),
  simulateTraffic: (data) => apiClient.post('/simulate/traffic', data),
  simulateDemand: (data) => apiClient.post('/simulate/demand', data),
  simulateCombined: (data) => apiClient.post('/simulate/combined', data),
};

// Health check
export const healthAPI = {
  checkHealth: () => apiClient.get('/health'),
  getStatus: () => apiClient.get('/api/v1/status'),
};

export default apiClient;
