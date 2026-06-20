'use client';

/**
 * HOXBOX - Security Dashboard
 * App security monitoring and device status
 */

import { useState, useEffect } from 'react';

interface SecurityEvent {
  id: string;
  type: 'ROOT_DETECTED' | 'FRIDA_DETECTED' | 'SSL_VIOLATION' | 'TAMPERING' | 'DEBUG_MODE';
  deviceId: string;
  timestamp: Date;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  action: 'LOGGED' | 'BLOCKED' | 'WARNED';
}

interface SecurityStats {
  totalDevices: number;
  secureDevices: number;
  rootedDevices: number;
  emulatorDevices: number;
  blockedDevices: number;
}

export default function SecurityDashboard() {
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [stats, setStats] = useState<SecurityStats>({
    totalDevices: 0,
    secureDevices: 0,
    rootedDevices: 0,
    emulatorDevices: 0,
    blockedDevices: 0,
  });
  const [selectedEvent, setSelectedEvent] = useState<SecurityEvent | null>(null);

  useEffect(() => {
    // Load mock data
    loadMockData();
  }, []);

  const loadMockData = () => {
    setEvents([
      {
        id: 'SE001',
        type: 'ROOT_DETECTED',
        deviceId: 'dev_abc123',
        timestamp: new Date(Date.now() - 1000 * 60 * 5),
        severity: 'HIGH',
        action: 'BLOCKED',
      },
      {
        id: 'SE002',
        type: 'FRIDA_DETECTED',
        deviceId: 'dev_def456',
        timestamp: new Date(Date.now() - 1000 * 60 * 15),
        severity: 'CRITICAL',
        action: 'BLOCKED',
      },
      {
        id: 'SE003',
        type: 'SSL_VIOLATION',
        deviceId: 'dev_ghi789',
        timestamp: new Date(Date.now() - 1000 * 60 * 30),
        severity: 'MEDIUM',
        action: 'WARNED',
      },
      {
        id: 'SE004',
        type: 'DEBUG_MODE',
        deviceId: 'dev_jkl012',
        timestamp: new Date(Date.now() - 1000 * 60 * 45),
        severity: 'LOW',
        action: 'LOGGED',
      },
      {
        id: 'SE005',
        type: 'TAMPERING',
        deviceId: 'dev_mno345',
        timestamp: new Date(Date.now() - 1000 * 60 * 60),
        severity: 'CRITICAL',
        action: 'BLOCKED',
      },
    ]);

    setStats({
      totalDevices: 15420,
      secureDevices: 14890,
      rootedDevices: 45,
      emulatorDevices: 23,
      blockedDevices: 12,
    });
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

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'ROOT_DETECTED': return '🔓';
      case 'FRIDA_DETECTED': return '🐸';
      case 'SSL_VIOLATION': return '🔒';
      case 'TAMPERING': return '🛡️';
      case 'DEBUG_MODE': return '🐛';
      default: return '❓';
    }
  };

  const securePercentage = Math.round((stats.secureDevices / stats.totalDevices) * 100);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">🛡️ Security Dashboard</h1>
          <p className="text-gray-400 mt-1">App integrity and device security monitoring</p>
        </div>
        <div className="flex gap-4">
          <div className="bg-gray-800 border border-gray-700 rounded px-4 py-2 flex items-center gap-2">
            <span className="text-green-500">●</span>
            <span>System Online</span>
          </div>
          <button className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded">
            📊 Security Report
          </button>
        </div>
      </div>

      {/* Security Score */}
      <div className="bg-gradient-to-r from-green-900 to-blue-900 rounded-xl p-8 mb-8 border border-green-700">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-5xl font-bold mb-2">{securePercentage}%</h2>
            <p className="text-2xl text-green-400 font-medium">Devices Secure</p>
            <p className="text-gray-400 mt-2">
              {stats.totalDevices.toLocaleString()} total devices monitored
            </p>
          </div>
          <div className="relative w-40 h-40">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="80"
                cy="80"
                r="70"
                stroke="currentColor"
                strokeWidth="12"
                fill="none"
                className="text-gray-700"
              />
              <circle
                cx="80"
                cy="80"
                r="70"
                stroke="currentColor"
                strokeWidth="12"
                fill="none"
                strokeDasharray={`${securePercentage * 4.4} 440`}
                className="text-green-500"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-3xl">🛡️</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-5 gap-4 mb-8">
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <p className="text-gray-400 text-sm">Secure Devices</p>
          <p className="text-3xl font-bold text-green-500 mt-2">{stats.secureDevices}</p>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <p className="text-gray-400 text-sm">Rooted Devices</p>
          <p className="text-3xl font-bold text-orange-500 mt-2">{stats.rootedDevices}</p>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <p className="text-gray-400 text-sm">Emulators</p>
          <p className="text-3xl font-bold text-yellow-500 mt-2">{stats.emulatorDevices}</p>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <p className="text-gray-400 text-sm">Blocked</p>
          <p className="text-3xl font-bold text-red-500 mt-2">{stats.blockedDevices}</p>
        </div>
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <p className="text-gray-400 text-sm">Premium Users</p>
          <p className="text-3xl font-bold text-blue-500 mt-2">{stats.totalDevices - stats.blockedDevices}</p>
        </div>
      </div>

      {/* Events Table */}
      <div className="bg-gray-800 rounded-lg border border-gray-700">
        <div className="p-4 border-b border-gray-700">
          <h2 className="text-xl font-bold">Security Events</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-left">Device ID</th>
                <th className="px-4 py-3 text-left">Time</th>
                <th className="px-4 py-3 text-left">Severity</th>
                <th className="px-4 py-3 text-left">Action</th>
                <th className="px-4 py-3 text-left">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-gray-700">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span>{getTypeIcon(event.type)}</span>
                      <span className="font-medium">{event.type.replace('_', ' ')}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-sm">{event.deviceId}</td>
                  <td className="px-4 py-3 text-sm text-gray-400">
                    {event.timestamp.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs ${getSeverityColor(event.severity)}`}>
                      {event.severity}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-sm ${
                      event.action === 'BLOCKED' ? 'text-red-500' :
                      event.action === 'WARNED' ? 'text-yellow-500' :
                      'text-gray-400'
                    }`}>
                      {event.action}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button 
                      onClick={() => setSelectedEvent(event)}
                      className="text-blue-400 hover:text-blue-300 text-sm"
                    >
                      View →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Security Actions */}
      <div className="grid grid-cols-3 gap-4 mt-8">
        <button className="bg-gray-800 border border-gray-700 rounded-lg p-6 hover:bg-gray-700 text-left">
          <h3 className="text-lg font-bold flex items-center gap-2">
            🔄 Push Security Update
          </h3>
          <p className="text-gray-400 text-sm mt-2">
            Force security check on all devices
          </p>
        </button>
        <button className="bg-gray-800 border border-gray-700 rounded-lg p-6 hover:bg-gray-700 text-left">
          <h3 className="text-lg font-bold flex items-center gap-2">
            📱 Device Management
          </h3>
          <p className="text-gray-400 text-sm mt-2">
            View and manage all registered devices
          </p>
        </button>
        <button className="bg-gray-800 border border-gray-700 rounded-lg p-6 hover:bg-gray-700 text-left">
          <h3 className="text-lg font-bold flex items-center gap-2">
            🔐 SSL Certificate Management
          </h3>
          <p className="text-gray-400 text-sm mt-2">
            Manage pinned certificates
          </p>
        </button>
      </div>
    </div>
  );
}
