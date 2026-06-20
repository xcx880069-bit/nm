'use client';

/**
 * HOXBOX - Fraud Monitoring Dashboard
 * Real-time fraud detection and monitoring
 */

import { useState, useEffect } from 'react';

// Mock data types
interface FraudAlert {
  id: string;
  userId: string;
  type: 'COIN_FRAUD' | 'AD_FRAUD' | 'PURCHASE_FRAUD' | 'AUTH_FRAUD' | 'VPN_DETECTED';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  timestamp: Date;
  status: 'PENDING' | 'REVIEWED' | 'BLOCKED' | 'CLEARED';
  riskScore: number;
}

interface SecurityMetric {
  name: string;
  value: number;
  change: number;
  trend: 'up' | 'down' | 'stable';
}

export default function FraudDashboard() {
  const [alerts, setAlerts] = useState<FraudAlert[]>([]);
  const [metrics, setMetrics] = useState<SecurityMetric[]>([]);
  const [selectedAlert, setSelectedAlert] = useState<FraudAlert | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('24h');

  useEffect(() => {
    // Load mock data
    loadMockData();
    
    // Simulate real-time updates
    const interval = setInterval(loadMockData, 30000);
    return () => clearInterval(interval);
  }, [timeRange]);

  const loadMockData = () => {
    // Mock alerts
    setAlerts([
      {
        id: 'FA001',
        userId: 'usr_1234',
        type: 'COIN_FRAUD',
        severity: 'HIGH',
        description: 'User earned 5000 coins in 1 hour via repeated ad watches',
        timestamp: new Date(Date.now() - 1000 * 60 * 5),
        status: 'PENDING',
        riskScore: 87,
      },
      {
        id: 'FA002',
        userId: 'usr_5678',
        type: 'VPN_DETECTED',
        severity: 'MEDIUM',
        description: 'VPN connection detected from known proxy range',
        timestamp: new Date(Date.now() - 1000 * 60 * 15),
        status: 'REVIEWED',
        riskScore: 62,
      },
      {
        id: 'FA003',
        userId: 'usr_9012',
        type: 'AD_FRAUD',
        severity: 'CRITICAL',
        description: 'Ad completed in under 2 seconds - likely bot',
        timestamp: new Date(Date.now() - 1000 * 60 * 30),
        status: 'BLOCKED',
        riskScore: 95,
      },
      {
        id: 'FA004',
        userId: 'usr_3456',
        type: 'PURCHASE_FRAUD',
        severity: 'HIGH',
        description: 'Large purchase from new account with VPN',
        timestamp: new Date(Date.now() - 1000 * 60 * 45),
        status: 'PENDING',
        riskScore: 78,
      },
      {
        id: 'FA005',
        userId: 'usr_7890',
        type: 'AUTH_FRAUD',
        severity: 'MEDIUM',
        description: 'Multiple failed login attempts from different regions',
        timestamp: new Date(Date.now() - 1000 * 60 * 60),
        status: 'CLEARED',
        riskScore: 45,
      },
    ]);

    // Mock metrics
    setMetrics([
      { name: 'Active Fraud Attempts', value: 23, change: -12, trend: 'down' },
      { name: 'Blocked Transactions', value: 156, change: 8, trend: 'up' },
      { name: 'VPN Detections', value: 89, change: -5, trend: 'down' },
      { name: 'Rooted Devices', value: 34, change: 2, trend: 'stable' },
      { name: 'Avg Risk Score', value: 67, change: -3, trend: 'down' },
      { name: 'Review Queue', value: 12, change: 4, trend: 'up' },
    ]);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'bg-red-600';
      case 'HIGH': return 'bg-orange-500';
      case 'MEDIUM': return 'bg-yellow-500';
      case 'LOW': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'text-yellow-500';
      case 'REVIEWED': return 'text-blue-500';
      case 'BLOCKED': return 'text-red-500';
      case 'CLEARED': return 'text-green-500';
      default: return 'text-gray-500';
    }
  };

  const filteredAlerts = alerts.filter(alert => {
    if (filter === 'all') return true;
    if (filter === 'critical') return alert.severity === 'CRITICAL';
    if (filter === 'pending') return alert.status === 'PENDING';
    return alert.type === filter;
  });

  const criticalCount = alerts.filter(a => a.severity === 'CRITICAL' && a.status === 'PENDING').length;

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">🔒 Fraud Monitoring Center</h1>
          <p className="text-gray-400 mt-1">Real-time security monitoring and fraud detection</p>
        </div>
        <div className="flex gap-4">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as any)}
            className="bg-gray-800 border border-gray-700 rounded px-4 py-2"
          >
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
          <button className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded flex items-center gap-2">
            <span>📊</span> Export Report
          </button>
        </div>
      </div>

      {/* Critical Alert Banner */}
      {criticalCount > 0 && (
        <div className="bg-red-900 border border-red-600 rounded-lg p-4 mb-6 flex items-center gap-4">
          <span className="text-4xl">🚨</span>
          <div>
            <h2 className="text-xl font-bold">Critical Alerts Requiring Attention</h2>
            <p>{criticalCount} critical fraud attempt(s) need immediate review</p>
          </div>
          <button className="ml-auto bg-red-600 hover:bg-red-700 px-6 py-3 rounded font-bold">
            Review Now
          </button>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-6 gap-4 mb-8">
        {metrics.map((metric, index) => (
          <div key={index} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400 text-sm">{metric.name}</p>
            <p className="text-3xl font-bold mt-2">{metric.value}</p>
            <div className="flex items-center gap-2 mt-2">
              <span className={`text-sm ${metric.trend === 'up' ? 'text-green-500' : metric.trend === 'down' ? 'text-red-500' : 'text-gray-500'}`}>
                {metric.trend === 'up' ? '↑' : metric.trend === 'down' ? '↓' : '→'} {Math.abs(metric.change)}%
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-3 gap-6">
        {/* Alerts List */}
        <div className="col-span-2">
          <div className="bg-gray-800 rounded-lg border border-gray-700">
            <div className="p-4 border-b border-gray-700 flex justify-between items-center">
              <h2 className="text-xl font-bold">Recent Alerts</h2>
              <div className="flex gap-2">
                {['all', 'critical', 'pending', 'COIN_FRAUD', 'VPN_DETECTED'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-3 py-1 rounded text-sm ${filter === f ? 'bg-blue-600' : 'bg-gray-700'}`}
                  >
                    {f === 'all' ? 'All' : f === 'critical' ? '🔴 Critical' : f}
                  </button>
                ))}
              </div>
            </div>
            <div className="divide-y divide-gray-700 max-h-96 overflow-y-auto">
              {filteredAlerts.map((alert) => (
                <div
                  key={alert.id}
                  onClick={() => setSelectedAlert(alert)}
                  className={`p-4 hover:bg-gray-700 cursor-pointer ${selectedAlert?.id === alert.id ? 'bg-gray-700' : ''}`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <span className={`w-3 h-3 rounded-full ${getSeverityColor(alert.severity)}`} />
                      <div>
                        <p className="font-medium">{alert.type.replace('_', ' ')}</p>
                        <p className="text-sm text-gray-400">{alert.description}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-400">
                        {alert.timestamp.toLocaleTimeString()}
                      </p>
                      <p className={`text-sm font-medium ${getStatusColor(alert.status)}`}>
                        {alert.status}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-xs text-gray-500">User: {alert.userId}</span>
                    <span className="text-xs bg-gray-700 px-2 py-1 rounded">
                      Risk: {alert.riskScore}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Alert Details */}
        <div className="col-span-1">
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-4 sticky top-4">
            {selectedAlert ? (
              <>
                <h3 className="text-lg font-bold mb-4">Alert Details</h3>
                <div className="space-y-4">
                  <div>
                    <p className="text-gray-400 text-sm">Alert ID</p>
                    <p className="font-mono">{selectedAlert.id}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">User ID</p>
                    <p className="font-mono">{selectedAlert.userId}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Severity</p>
                    <span className={`px-2 py-1 rounded text-sm ${getSeverityColor(selectedAlert.severity)}`}>
                      {selectedAlert.severity}
                    </span>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Risk Score</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-700 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${selectedAlert.riskScore > 80 ? 'bg-red-500' : selectedAlert.riskScore > 50 ? 'bg-yellow-500' : 'bg-green-500'}`}
                          style={{ width: `${selectedAlert.riskScore}%` }}
                        />
                      </div>
                      <span>{selectedAlert.riskScore}%</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Description</p>
                    <p className="text-sm">{selectedAlert.description}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Actions</p>
                    <div className="flex gap-2 mt-2">
                      <button className="flex-1 bg-red-600 hover:bg-red-700 py-2 rounded text-sm">
                        Block User
                      </button>
                      <button className="flex-1 bg-green-600 hover:bg-green-700 py-2 rounded text-sm">
                        Clear Alert
                      </button>
                    </div>
                    <button className="w-full mt-2 bg-gray-700 hover:bg-gray-600 py-2 rounded text-sm">
                      View User Details
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center text-gray-500 py-8">
                <p className="text-4xl mb-4">👆</p>
                <p>Select an alert to view details</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
