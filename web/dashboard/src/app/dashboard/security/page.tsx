'use client';

/**
 * HOXBOX - Security Dashboard
 * App security monitoring and device status
 */

import { useState, useEffect, useCallback } from 'react';
import { Shield, RefreshCw, FileText } from 'lucide-react';

interface SecurityEvent {
  id: string;
  type: 'ROOT_DETECTED' | 'FRIDA_DETECTED' | 'SSL_VIOLATION' | 'TAMPERING' | 'DEBUG_MODE';
  deviceId: string;
  timestamp: string;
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
  const [stats, setStats] = useState<SecurityStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const getApiUrl = () => process.env.NEXT_PUBLIC_API_URL || '/api';

  const jsonHeaders = () => ({
    'Content-Type': 'application/json',
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const apiUrl = getApiUrl();

      const [eventsRes, statsRes] = await Promise.all([
        fetch(`${apiUrl}/security/events`, {
          headers: jsonHeaders(),
          credentials: 'include',
        }).catch(() => null),
        fetch(`${apiUrl}/security/stats`, {
          headers: jsonHeaders(),
          credentials: 'include',
        }).catch(() => null),
      ]);

      if (eventsRes?.ok) {
        const eventsData = await eventsRes.json();
        setEvents(eventsData.events || eventsData.data || []);
      }

      if (statsRes?.ok) {
        const statsData = await statsRes.json();
        setStats(statsData.stats || statsData.data || null);
      }
    } catch {
      setError('فشل في تحميل البيانات. يرجى المحاولة مرة أخرى.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'bg-red-600';
      case 'HIGH': return 'bg-orange-500';
      case 'MEDIUM': return 'bg-yellow-500';
      case 'LOW': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'ROOT_DETECTED': return 'كشف روت';
      case 'FRIDA_DETECTED': return 'كشف فريدا';
      case 'SSL_VIOLATION': return 'انتهاك SSL';
      case 'TAMPERING': return 'تلاعب';
      case 'DEBUG_MODE': return 'وضع التصحيح';
      default: return type;
    }
  };

  const securePercentage = stats && stats.totalDevices > 0
    ? Math.round((stats.secureDevices / stats.totalDevices) * 100)
    : 0;

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">لوحة الأمان</h1>
          <p className="text-gray-400 mt-1">مراقبة سلامة التطبيق وأمان الأجهزة</p>
        </div>
        <div className="flex gap-4">
          <div className="bg-white border border-gray-200 rounded px-4 py-2 flex items-center gap-2">
            <span className="text-green-500">●</span>
            <span>النظام متصل</span>
          </div>
          <button
            onClick={fetchData}
            className="bg-white border border-gray-200 hover:bg-gray-50 px-4 py-2 rounded flex items-center gap-2"
          >
            <RefreshCw size={16} /> تحديث
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-red-700">{error}</p>
          <button onClick={fetchData} className="mt-2 text-red-600 underline">إعادة المحاولة</button>
        </div>
      )}

      {stats && (
        <>
          <div className="bg-gradient-to-r from-green-500 to-blue-500 rounded-xl p-8 mb-8">
            <div className="flex items-center justify-between text-white">
              <div>
                <h2 className="text-5xl font-bold mb-2">{securePercentage}%</h2>
                <p className="text-2xl font-medium">أجهزة آمنة</p>
                <p className="text-green-100 mt-2">
                  {stats.totalDevices.toLocaleString()} جهاز مراقب
                </p>
              </div>
              <div className="relative w-40 h-40">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="80" cy="80" r="70"
                    stroke="currentColor" strokeWidth="12" fill="none"
                    className="text-green-200"
                  />
                  <circle
                    cx="80" cy="80" r="70"
                    stroke="currentColor" strokeWidth="12" fill="none"
                    strokeDasharray={`${securePercentage * 4.4} 440`}
                    className="text-white"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Shield size={32} className="text-white" />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-4 mb-8">
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <p className="text-gray-500 text-sm">أجهزة آمنة</p>
              <p className="text-3xl font-bold text-green-500 mt-2">{stats.secureDevices}</p>
            </div>
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <p className="text-gray-500 text-sm">أجهزة مخترقة</p>
              <p className="text-3xl font-bold text-orange-500 mt-2">{stats.rootedDevices}</p>
            </div>
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <p className="text-gray-500 text-sm">أجهزة وهمية</p>
              <p className="text-3xl font-bold text-yellow-500 mt-2">{stats.emulatorDevices}</p>
            </div>
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <p className="text-gray-500 text-sm">محظورة</p>
              <p className="text-3xl font-bold text-red-500 mt-2">{stats.blockedDevices}</p>
            </div>
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <p className="text-gray-500 text-sm">مستخدمون نشطون</p>
              <p className="text-3xl font-bold text-blue-500 mt-2">{stats.totalDevices - stats.blockedDevices}</p>
            </div>
          </div>
        </>
      )}

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-4 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-xl font-bold">أحداث الأمان</h2>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded flex items-center gap-2">
            <FileText size={16} /> تقرير الأمان
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-right">النوع</th>
                <th className="px-4 py-3 text-right">رقم الجهاز</th>
                <th className="px-4 py-3 text-right">الوقت</th>
                <th className="px-4 py-3 text-right">الخطورة</th>
                <th className="px-4 py-3 text-right">الإجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500">جاري التحميل...</td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500">لا توجد أحداث</td>
                </tr>
              ) : (
                events.map((event) => (
                  <tr key={event.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className="font-medium">{getTypeLabel(event.type)}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-sm">{event.deviceId}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(event.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs text-white ${getSeverityColor(event.severity)}`}>
                        {event.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-sm ${
                        event.action === 'BLOCKED' ? 'text-red-500' :
                        event.action === 'WARNED' ? 'text-yellow-500' :
                        'text-gray-500'
                      }`}>
                        {event.action === 'BLOCKED' ? 'محظور' : event.action === 'WARNED' ? 'تحذير' : 'مسجل'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
