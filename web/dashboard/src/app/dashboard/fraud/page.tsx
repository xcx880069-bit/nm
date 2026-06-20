'use client';

/**
 * HOXBOX - Fraud Monitoring Dashboard
 * Real-time fraud detection and monitoring
 */

import { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, Download, Filter } from 'lucide-react';

interface FraudAlert {
  id: string;
  userId: string;
  type: 'COIN_FRAUD' | 'AD_FRAUD' | 'PURCHASE_FRAUD' | 'AUTH_FRAUD' | 'VPN_DETECTED';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  timestamp: string;
  status: 'PENDING' | 'REVIEWED' | 'BLOCKED' | 'CLEARED';
  riskScore: number;
}

interface FraudMetrics {
  activeFraudAttempts: number;
  blockedTransactions: number;
  vpnDetections: number;
  rootedDevices: number;
  avgRiskScore: number;
  reviewQueue: number;
}

export default function FraudDashboard() {
  const [alerts, setAlerts] = useState<FraudAlert[]>([]);
  const [metrics, setMetrics] = useState<FraudMetrics | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<FraudAlert | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('24h');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const getApiUrl = () => process.env.NEXT_PUBLIC_API_URL || '/api';

  const jsonHeaders = () => {
    // Token is in httpOnly cookie, so it's sent automatically with credentials
    return {
      'Content-Type': 'application/json',
    };
  };

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const apiUrl = getApiUrl();

      const [alertsRes, metricsRes] = await Promise.all([
        fetch(`${apiUrl}/fraud/alerts?timeRange=${timeRange}&filter=${filter}`, {
          headers: jsonHeaders(),
          credentials: 'include',
        }).catch(() => null),
        fetch(`${apiUrl}/fraud/metrics?timeRange=${timeRange}`, {
          headers: jsonHeaders(),
          credentials: 'include',
        }).catch(() => null),
      ]);

      if (alertsRes?.ok) {
        const alertsData = await alertsRes.json();
        setAlerts(alertsData.alerts || alertsData.data || []);
      }

      if (metricsRes?.ok) {
        const metricsData = await metricsRes.json();
        setMetrics(metricsData.metrics || metricsData.data || null);
      }
    } catch {
      setError('فشل في تحميل البيانات. يرجى المحاولة مرة أخرى.');
    } finally {
      setLoading(false);
    }
  }, [timeRange, filter]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleBlockUser = async (userId: string) => {
    try {
      const apiUrl = getApiUrl();
      const res = await fetch(`${apiUrl}/fraud/block-user`, {
        method: 'POST',
        headers: jsonHeaders(),
        credentials: 'include',
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) throw new Error('فشل في حظر المستخدم');
      fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'فشل في حظر المستخدم');
    }
  };

  const handleClearAlert = async (alertId: string) => {
    try {
      const apiUrl = getApiUrl();
      const res = await fetch(`${apiUrl}/fraud/alerts/${alertId}/clear`, {
        method: 'POST',
        headers: jsonHeaders(),
        credentials: 'include',
      });
      if (!res.ok) throw new Error('فشل في مسح التنبيه');
      fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'فشل في مسح التنبيه');
    }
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
    <div className="p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">مراقبة الاحتيال</h1>
          <p className="text-gray-400 mt-1">المراقبة في الوقت الفعلي والكشف عن الاحتيال</p>
        </div>
        <div className="flex gap-4">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as '24h' | '7d' | '30d')}
            className="bg-white border border-gray-200 rounded px-4 py-2"
          >
            <option value="24h">آخر 24 ساعة</option>
            <option value="7d">آخر 7 أيام</option>
            <option value="30d">آخر 30 يوم</option>
          </select>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded flex items-center gap-2">
            <Download size={16} /> تصدير التقرير
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-red-700">{error}</p>
          <button onClick={() => { setError(''); fetchData(); }} className="mt-2 text-red-600 underline">إعادة المحاولة</button>
        </div>
      )}

      {criticalCount > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-center gap-4">
          <AlertTriangle size={32} className="text-red-400" />
          <div>
            <h2 className="text-xl font-bold">تنبيهات حرجة تتطلب اهتماماً</h2>
            <p>{criticalCount} محاولة احتيال حرجة تحتاج مراجعة فورية</p>
          </div>
          <button className="ml-auto bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded font-bold">
            مراجعة الآن
          </button>
        </div>
      )}

      {metrics && (
        <div className="grid grid-cols-6 gap-4 mb-8">
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <p className="text-gray-500 text-sm">محاولات الاحتيال النشطة</p>
            <p className="text-3xl font-bold mt-2">{metrics.activeFraudAttempts}</p>
          </div>
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <p className="text-gray-500 text-sm">المعاملات المحظورة</p>
            <p className="text-3xl font-bold mt-2">{metrics.blockedTransactions}</p>
          </div>
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <p className="text-gray-500 text-sm">كشف VPN</p>
            <p className="text-3xl font-bold mt-2">{metrics.vpnDetections}</p>
          </div>
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <p className="text-gray-500 text-sm">أجهزة مخترقة</p>
            <p className="text-3xl font-bold mt-2">{metrics.rootedDevices}</p>
          </div>
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <p className="text-gray-500 text-sm">متوسط درجة الخطر</p>
            <p className="text-3xl font-bold mt-2">{metrics.avgRiskScore}</p>
          </div>
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <p className="text-gray-500 text-sm">طابور المراجعة</p>
            <p className="text-3xl font-bold mt-2">{metrics.reviewQueue}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          <div className="bg-white rounded-lg border border-gray-200">
            <div className="p-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-xl font-bold">التنبيهات الأخيرة</h2>
              <div className="flex gap-2">
                <Filter size={16} className="text-gray-400" />
                {[
                  { key: 'all', label: 'الكل' },
                  { key: 'critical', label: 'حرج' },
                  { key: 'pending', label: 'قيد المراجعة' },
                  { key: 'COIN_FRAUD', label: 'احتيال عملات' },
                  { key: 'VPN_DETECTED', label: 'VPN' },
                ].map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setFilter(f.key)}
                    className={`px-3 py-1 rounded text-sm ${filter === f.key ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
              {loading ? (
                <div className="p-8 text-center text-gray-500">جاري التحميل...</div>
              ) : filteredAlerts.length === 0 ? (
                <div className="p-8 text-center text-gray-500">لا توجد تنبيهات</div>
              ) : (
                filteredAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    onClick={() => setSelectedAlert(alert)}
                    className={`p-4 hover:bg-gray-50 cursor-pointer ${selectedAlert?.id === alert.id ? 'bg-gray-50' : ''}`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <span className={`w-3 h-3 rounded-full ${getSeverityColor(alert.severity)}`} />
                        <div>
                          <p className="font-medium">{alert.type.replace('_', ' ')}</p>
                          <p className="text-sm text-gray-500">{alert.description}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500">
                          {new Date(alert.timestamp).toLocaleTimeString()}
                        </p>
                        <p className={`text-sm font-medium ${getStatusColor(alert.status)}`}>
                          {alert.status}
                        </p>
                      </div>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-xs text-gray-500">المستخدم: {alert.userId}</span>
                      <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                        الخطر: {alert.riskScore}%
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="col-span-1">
          <div className="bg-white rounded-lg border border-gray-200 p-4 sticky top-4">
            {selectedAlert ? (
              <>
                <h3 className="text-lg font-bold mb-4">تفاصيل التنبيه</h3>
                <div className="space-y-4">
                  <div>
                    <p className="text-gray-500 text-sm">رقم التنبيه</p>
                    <p className="font-mono">{selectedAlert.id}</p>
                  </div>
                  <div>
                    <p className="text-gray-500 text-sm">رقم المستخدم</p>
                    <p className="font-mono">{selectedAlert.userId}</p>
                  </div>
                  <div>
                    <p className="text-gray-500 text-sm">الخطورة</p>
                    <span className={`px-2 py-1 rounded text-sm ${getSeverityColor(selectedAlert.severity)}`}>
                      {selectedAlert.severity}
                    </span>
                  </div>
                  <div>
                    <p className="text-gray-500 text-sm">درجة الخطر</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${selectedAlert.riskScore > 80 ? 'bg-red-500' : selectedAlert.riskScore > 50 ? 'bg-yellow-500' : 'bg-green-500'}`}
                          style={{ width: `${selectedAlert.riskScore}%` }}
                        />
                      </div>
                      <span>{selectedAlert.riskScore}%</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-gray-500 text-sm">الوصف</p>
                    <p className="text-sm">{selectedAlert.description}</p>
                  </div>
                  <div>
                    <p className="text-gray-500 text-sm">الإجراءات</p>
                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={() => handleBlockUser(selectedAlert.userId)}
                        className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded text-sm"
                      >
                        حظر المستخدم
                      </button>
                      <button
                        onClick={() => handleClearAlert(selectedAlert.id)}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded text-sm"
                      >
                        مسح التنبيه
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center text-gray-400 py-8">
                <p>اختر تنبيهاً لعرض التفاصيل</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
