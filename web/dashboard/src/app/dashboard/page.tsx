'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Film,
  Coins,
  Eye,
  TrendingUp,
  BarChart3,
} from 'lucide-react';

interface DashboardStats {
  totalUsers: number;
  totalSeries: number;
  totalCoins: number;
  totalViews: number;
  todayViews: number;
  activeUsers: number;
}

interface RecentActivity {
  id: number;
  user: string;
  action: string;
  time: string;
}

export default function DashboardHome() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const getApiUrl = () => process.env.NEXT_PUBLIC_API_URL || '/api';

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const apiUrl = getApiUrl();

      const [statsRes, activityRes] = await Promise.all([
        fetch(`${apiUrl}/dashboard/stats`, {
          credentials: 'include',
        }).catch(() => null),
        fetch(`${apiUrl}/dashboard/recent-activity`, {
          credentials: 'include',
        }).catch(() => null),
      ]);

      if (statsRes?.ok) {
        const statsData = await statsRes.json();
        setStats(statsData.stats || statsData.data || null);
      }

      if (activityRes?.ok) {
        const activityData = await activityRes.json();
        setRecentActivity(activityData.activities || activityData.data || []);
      }
    } catch {
      setError('فشل في تحميل البيانات');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  return (
    <div className="p-8">
      <header className="mb-8">
        <h2 className="text-3xl font-bold text-gray-800">لوحة التحكم</h2>
        <p className="text-gray-600">مرحباً بك في لوحة تحكم HOXBOX</p>
      </header>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-6">
          <p>{error}</p>
          <button onClick={fetchDashboardData} className="mt-2 text-red-500 underline text-sm">إعادة المحاولة</button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={<Users className="text-blue-500" size={24} />}
          label="إجمالي المستخدمين"
          value={stats?.totalUsers?.toLocaleString() || (loading ? '...' : '—')}
          trend="+12%"
        />
        <StatCard
          icon={<Film className="text-purple-500" size={24} />}
          label="إجمالي المسلسلات"
          value={stats?.totalSeries?.toString() || (loading ? '...' : '—')}
          trend="+5"
        />
        <StatCard
          icon={<Coins className="text-yellow-500" size={24} />}
          label="إجمالي العملات"
          value={stats?.totalCoins ? (stats.totalCoins / 1000000).toFixed(1) + 'M' : (loading ? '...' : '—')}
          trend="+8%"
        />
        <StatCard
          icon={<Eye className="text-green-500" size={24} />}
          label="إجمالي المشاهدات"
          value={stats?.totalViews ? (stats.totalViews / 1000000).toFixed(1) + 'M' : (loading ? '...' : '—')}
          trend="+15%"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <TrendingUp size={20} className="text-green-500" />
            المشاهدات خلال الأسبوع
          </h3>
          <div className="h-48 flex items-center justify-center text-gray-400">
            <BarChart3 size={48} />
            <span className="mr-2">رسم بياني للمشاهدات</span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Users size={20} className="text-blue-500" />
            المستخدمين النشطين الآن
          </h3>
          <div className="flex items-center justify-center h-48">
            <div className="text-center">
              <span className="text-6xl font-bold text-blue-500">
                {stats?.activeUsers ?? (loading ? '...' : '—')}
              </span>
              <p className="text-gray-600 mt-2">مستخدم متصل الآن</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4">النشاط الأخير</h3>
        {loading ? (
          <div className="text-center py-8 text-gray-400">جاري التحميل...</div>
        ) : recentActivity.length === 0 ? (
          <div className="text-center py-8 text-gray-400">لا يوجد نشاط حديث</div>
        ) : (
          <div className="space-y-4">
            {recentActivity.map((activity) => (
              <div
                key={activity.id}
                className="flex items-center justify-between py-3 border-b last:border-0"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                    <Users size={18} className="text-gray-500" />
                  </div>
                  <div>
                    <p className="font-medium">{activity.user}</p>
                    <p className="text-sm text-gray-500">{activity.action}</p>
                  </div>
                </div>
                <span className="text-sm text-gray-400">{activity.time}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  trend,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  trend: string;
}) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        {icon}
        <span className="text-green-500 text-sm font-medium">{trend}</span>
      </div>
      <p className="text-gray-600 text-sm mb-1">{label}</p>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
    </div>
  );
}
