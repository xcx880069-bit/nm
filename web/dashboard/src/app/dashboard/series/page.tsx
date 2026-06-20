'use client';
import { useState, useEffect } from 'react';

interface Series {
  id: string;
  title: string;
  genre: string;
  episodesCount: number;
  status: string;
  createdAt: string;
}

export default function SeriesPage() {
  const [series, setSeries] = useState<Series[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
    fetch(`${apiUrl}/series?page=1&limit=50`, {
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    })
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch');
        return res.json();
      })
      .then(data => { setSeries(data.data || data.items || []); setLoading(false); })
      .catch(err => { setError(err.message); setLoading(false); });
  }, []);

  const filtered = series.filter(s => {
    const matchesSearch = s.title?.includes(search) || s.genre?.includes(search);
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) return <div className="p-6">جاري التحميل...</div>;
  if (error) return <div className="p-6 text-red-500">{error}</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">إدارة المسلسلات</h1>
      <div className="flex gap-4 mb-4">
        <input
          type="text"
          placeholder="بحث عن مسلسل..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="p-2 border rounded w-full max-w-md"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="p-2 border rounded"
        >
          <option value="all">الكل</option>
          <option value="active">نشط</option>
          <option value="ended">منتهي</option>
          <option value="upcoming">قادم</option>
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b">
              <th className="text-right p-3">العنوان</th>
              <th className="text-right p-3">التصنيف</th>
              <th className="text-right p-3">عدد الحلقات</th>
              <th className="text-right p-3">الحالة</th>
              <th className="text-right p-3">التاريخ</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(item => (
              <tr key={item.id} className="border-b hover:bg-gray-50">
                <td className="p-3">{item.title}</td>
                <td className="p-3">{item.genre || '-'}</td>
                <td className="p-3">{item.episodesCount || 0}</td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs ${
                    item.status === 'active' ? 'bg-green-100 text-green-700' :
                    item.status === 'ended' ? 'bg-gray-100 text-gray-700' :
                    'bg-blue-100 text-blue-700'
                  }`}>
                    {item.status}
                  </span>
                </td>
                <td className="p-3">{new Date(item.createdAt).toLocaleDateString('ar')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length === 0 && <p className="text-gray-500 mt-4">لا يوجد مسلسلات</p>}
    </div>
  );
}
