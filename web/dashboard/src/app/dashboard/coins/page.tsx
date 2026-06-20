'use client';

import { useState, useEffect, useCallback } from 'react';
import { Coins, TrendingUp, ArrowUpDown, RefreshCw } from 'lucide-react';

interface CoinTransaction {
  id: string;
  userId: string;
  username: string;
  type: 'DAILY_BONUS' | 'AD_REWARD' | 'PURCHASE' | 'EPISODE_UNLOCK' | 'EPISODE_REWARD';
  amount: number;
  createdAt: string;
}

interface CoinStats {
  totalCoinsInCirculation: number;
  totalTransactions: number;
  todayTransactions: number;
  avgCoinsPerUser: number;
}

export default function CoinsPage() {
  const [transactions, setTransactions] = useState<CoinTransaction[]>([]);
  const [stats, setStats] = useState<CoinStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const getApiUrl = () => process.env.NEXT_PUBLIC_API_URL || '/api';

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const apiUrl = getApiUrl();

      const [statsRes, txRes] = await Promise.all([
        fetch(`${apiUrl}/coins/admin/stats`, {
          credentials: 'include',
        }).catch(() => null),
        fetch(`${apiUrl}/coins/admin/transactions?limit=50`, {
          credentials: 'include',
        }).catch(() => null),
      ]);

      if (statsRes?.ok) {
        const data = await statsRes.json();
        setStats(data.stats || data.data || null);
      }

      if (txRes?.ok) {
        const data = await txRes.json();
        setTransactions(data.transactions || data.data || []);
      }
    } catch {
      setError('فشل في تحميل البيانات');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'DAILY_BONUS': return 'مكافأة يومية';
      case 'AD_REWARD': return 'مشاهدة إعلان';
      case 'PURCHASE': return 'شراء';
      case 'EPISODE_UNLOCK': return 'فتح حلقة';
      case 'EPISODE_REWARD': return 'مكافأة مشاهدة';
      default: return type;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'DAILY_BONUS': return 'bg-green-100 text-green-700';
      case 'AD_REWARD': return 'bg-blue-100 text-blue-700';
      case 'PURCHASE': return 'bg-purple-100 text-purple-700';
      case 'EPISODE_UNLOCK': return 'bg-red-100 text-red-700';
      case 'EPISODE_REWARD': return 'bg-yellow-100 text-yellow-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">إدارة العملات</h1>
          <p className="text-gray-600">عرض وإدارة نظام العملات والمعاملات</p>
        </div>
        <button
          onClick={fetchData}
          className="bg-white border border-gray-200 hover:bg-gray-50 px-4 py-2 rounded flex items-center gap-2"
        >
          <RefreshCw size={16} /> تحديث
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-6">
          <p>{error}</p>
          <button onClick={fetchData} className="mt-2 text-red-500 underline text-sm">إعادة المحاولة</button>
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <Coins className="text-yellow-500" size={24} />
              <TrendingUp className="text-green-500" size={16} />
            </div>
            <p className="text-gray-600 text-sm mb-1">إجمالي العملات المتداولة</p>
            <p className="text-2xl font-bold text-gray-800">
              {(stats.totalCoinsInCirculation / 1000000).toFixed(1)}M
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <ArrowUpDown className="text-blue-500" size={24} />
            </div>
            <p className="text-gray-600 text-sm mb-1">إجمالي المعاملات</p>
            <p className="text-2xl font-bold text-gray-800">
              {stats.totalTransactions.toLocaleString()}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-6">
            <p className="text-gray-600 text-sm mb-1">معاملات اليوم</p>
            <p className="text-2xl font-bold text-gray-800">
              {stats.todayTransactions.toLocaleString()}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-6">
            <p className="text-gray-600 text-sm mb-1">متوسط العملات لكل مستخدم</p>
            <p className="text-2xl font-bold text-gray-800">
              {stats.avgCoinsPerUser.toLocaleString()}
            </p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-xl font-bold">آخر المعاملات</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">المستخدم</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">النوع</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">المبلغ</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">التاريخ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-gray-500">جاري التحميل...</td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-gray-500">لا توجد معاملات</td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">{tx.username || tx.userId}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs ${getTypeColor(tx.type)}`}>
                        {getTypeLabel(tx.type)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium">
                      <span className={tx.amount > 0 ? 'text-green-600' : 'text-red-600'}>
                        {tx.amount > 0 ? '+' : ''}{tx.amount.toLocaleString()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(tx.createdAt).toLocaleString('ar')}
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
