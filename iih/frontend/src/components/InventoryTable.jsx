import React, { useState, useEffect } from 'react';
import { Package, RefreshCw, AlertTriangle, CheckCircle, TrendingUp, Search, Filter, Download, ChevronDown } from 'lucide-react';
import { inventoryAPI } from '../services/api';

export default function InventoryTable() {
  const [inventory, setInventory] = useState([]);
  const [filteredInventory, setFilteredInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [warehouseFilter, setWarehouseFilter] = useState('All');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  useEffect(() => {
    fetchInventory();
  }, []);

  useEffect(() => {
    filterAndSortInventory();
  }, [inventory, searchTerm, statusFilter, warehouseFilter, sortConfig]);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const response = await inventoryAPI.getAllInventory();
      setInventory(response.data);
      setError(null);
    } catch (err) {
      setError('Failed to load inventory data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortInventory = () => {
    let filtered = [...inventory];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(item =>
        item.order_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.part_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.warehouse.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'All') {
      filtered = filtered.filter(item => item.status === statusFilter);
    }

    // Warehouse filter
    if (warehouseFilter !== 'All') {
      filtered = filtered.filter(item => item.warehouse === warehouseFilter);
    }

    // Sort
    if (sortConfig.key) {
      filtered.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (a[sortConfig.key] > b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }

    setFilteredInventory(filtered);
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const exportToCSV = () => {
    const headers = ['Order ID', 'Part Name', 'Warehouse', 'Current Stock', 'Reorder Level', 'Predicted Demand', 'Status', 'Urgency', 'Coverage Days', 'Reorder Qty'];
    const csvContent = [
      headers.join(','),
      ...filteredInventory.map(item => [
        item.order_id,
        item.part_name,
        item.warehouse,
        item.current_stock,
        item.reorder_level,
        item.predicted_demand,
        item.status,
        item.urgency,
        item.stock_coverage_days.toFixed(1),
        item.suggested_reorder_qty
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory_export_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      'Shortage': 'status-critical',
      'Optimal': 'status-normal',
      'Overstock': 'status-warning'
    };
    return statusMap[status] || 'status-low';
  };

  const getUrgencyBadge = (urgency) => {
    const urgencyMap = {
      'Critical': 'status-critical',
      'Normal': 'status-normal',
      'Low': 'status-low'
    };
    return urgencyMap[urgency] || 'status-normal';
  };

  // Get unique warehouses for filter
  const warehouses = ['All', ...new Set(inventory.map(item => item.warehouse))];

  // Calculate stats
  const stats = {
    total: filteredInventory.length,
    shortage: filteredInventory.filter(i => i.status === 'Shortage').length,
    optimal: filteredInventory.filter(i => i.status === 'Optimal').length,
    overstock: filteredInventory.filter(i => i.status === 'Overstock').length,
  };

  if (loading) return (
    <div className="card">
      <div className="card-header">
        <div className="card-title">
          <Package size={20} />
          Inventory Management
        </div>
      </div>
      <div className="loading-container">
        <RefreshCw className="loading-spinner" size={32} />
        <p>Loading inventory data...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="card">
      <div className="card-header">
        <div className="card-title">
          <Package size={20} />
          Inventory Management
        </div>
      </div>
      <div className="error-container">
        <AlertTriangle className="error-icon" />
        <div className="error-title">Error Loading Data</div>
        <p className="error-message">{error}</p>
        <button className="btn btn-primary" onClick={fetchInventory}>
          Try Again
        </button>
      </div>
    </div>
  );

  return (
    <div className="inventory-container">
      <div className="card-header">
        <div className="card-title">
          <Package size={20} />
          Inventory Management
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={fetchInventory}>
            <RefreshCw size={16} />
            Refresh
          </button>
          <button className="btn btn-success btn-sm" onClick={exportToCSV}>
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card info">
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">Total Items</div>
        </div>
        <div className="stat-card critical">
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{stats.shortage}</div>
          <div className="stat-label">Shortages</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.optimal}</div>
          <div className="stat-label">Optimal</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{stats.overstock}</div>
          <div className="stat-label">Overstock</div>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div className="search-input" style={{ flex: 1, minWidth: '250px' }}>
            <Search className="search-input-icon" size={18} />
            <input
              type="text"
              className="form-input"
              placeholder="Search by Order ID, Part Name, or Warehouse..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <Filter size={16} color="var(--text-muted)" />
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ minWidth: '140px' }}
            >
              <option value="All">All Status</option>
              <option value="Shortage">Shortage</option>
              <option value="Optimal">Optimal</option>
              <option value="Overstock">Overstock</option>
            </select>
          </div>

          <div className="filter-group">
            <select
              className="form-select"
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              style={{ minWidth: '160px' }}
            >
              {warehouses.map(w => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results count */}
      <div style={{ marginBottom: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
        Showing {filteredInventory.length} of {inventory.length} items
        {(searchTerm || statusFilter !== 'All' || warehouseFilter !== 'All') && ' (filtered)'}
      </div>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('order_id')} style={{ cursor: 'pointer' }}>
                Order ID {sortConfig.key === 'order_id' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('part_name')} style={{ cursor: 'pointer' }}>
                Part Name {sortConfig.key === 'part_name' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('warehouse')} style={{ cursor: 'pointer' }}>
                Warehouse {sortConfig.key === 'warehouse' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </th>
              <th onClick={() => handleSort('current_stock')} style={{ cursor: 'pointer' }}>
                Current Stock {sortConfig.key === 'current_stock' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </th>
              <th>Reorder Level</th>
              <th>Predicted Demand</th>
              <th onClick={() => handleSort('status')} style={{ cursor: 'pointer' }}>
                Status {sortConfig.key === 'status' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </th>
              <th>Urgency</th>
              <th>Coverage (Days)</th>
              <th>Reorder Qty</th>
            </tr>
          </thead>
          <tbody>
            {filteredInventory.map((item) => (
              <tr
                key={item.order_id}
                className={item.urgency === 'Critical' ? 'critical' : ''}
              >
                <td className="order-id">{item.order_id}</td>
                <td className="part-name">{item.part_name}</td>
                <td className="warehouse">{item.warehouse}</td>
                <td className="stock">{item.current_stock}</td>
                <td className="reorder-level">{item.reorder_level}</td>
                <td className="demand">{item.predicted_demand}</td>
                <td className="status">
                  <span className={`status-badge ${getStatusBadge(item.status)}`}>
                    {item.status === 'Shortage' && <AlertTriangle size={12} style={{ marginRight: '4px' }} />}
                    {item.status === 'Optimal' && <CheckCircle size={12} style={{ marginRight: '4px' }} />}
                    {item.status === 'Overstock' && <TrendingUp size={12} style={{ marginRight: '4px' }} />}
                    {item.status}
                  </span>
                </td>
                <td className="urgency">
                  <span className={`status-badge ${getUrgencyBadge(item.urgency)}`}>
                    {item.urgency}
                  </span>
                </td>
                <td className="coverage">
                  <strong>{item.stock_coverage_days.toFixed(1)}</strong>
                </td>
                <td className="reorder-qty">
                  <strong>{item.suggested_reorder_qty}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredInventory.length === 0 && (
        <div className="empty-state">
          <Package size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
          <div className="empty-state-title">No items found</div>
          <p className="empty-state-text">
            Try adjusting your search or filter criteria
          </p>
        </div>
      )}
    </div>
  );
}
