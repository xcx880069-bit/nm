'use client';
import { useState, useEffect } from 'react';

interface AppSettings {
  id: string;
  key: string;
  value: string;
  description: string;
  updatedAt: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
    fetch(`${apiUrl}/settings`, {
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    })
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch');
        return res.json();
      })
      .then(data => { setSettings(data.data || data.items || data.settings || []); setLoading(false); })
      .catch(err => { setError(err.message); setLoading(false); });
  }, []);

  const handleSave = async (setting: AppSettings) => {
    setSaving(setting.key);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
      const res = await fetch(`${apiUrl}/settings/${setting.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ value: setting.value }),
      });
      if (!res.ok) throw new Error('Failed to save');
    } catch {
      setError('فشل في حفظ الإعدادات');
    } finally {
      setSaving(null);
    }
  };

  const filtered = settings.filter(s =>
    s.key?.includes(search) || s.description?.includes(search)
  );

  if (loading) return <div className="p-6">جاري التحميل...</div>;
  if (error) return <div className="p-6 text-red-500">{error}</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">الإعدادات</h1>
      <input
        type="text"
        placeholder="بحث في الإعدادات..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-4 p-2 border rounded w-full max-w-md"
      />
      <div className="space-y-4">
        {filtered.map(setting => (
          <div key={setting.id} className="bg-white rounded-lg border p-4">
            <div className="flex justify-between items-center mb-2">
              <span className="font-medium">{setting.key}</span>
              <span className="text-xs text-gray-400">
                {new Date(setting.updatedAt).toLocaleDateString('ar')}
              </span>
            </div>
            <p className="text-sm text-gray-500 mb-2">{setting.description || '-'}</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={setting.value}
                onChange={(e) => {
                  setSettings(prev => prev.map(s =>
                    s.id === setting.id ? { ...s, value: e.target.value } : s
                  ));
                }}
                className="flex-1 p-2 border rounded text-sm"
                dir="ltr"
              />
              <button
                onClick={() => handleSave(setting)}
                disabled={saving === setting.key}
                className="px-4 py-2 bg-primary-600 text-white rounded text-sm hover:bg-primary-700 disabled:opacity-50"
              >
                {saving === setting.key ? 'جاري الحفظ...' : 'حفظ'}
              </button>
            </div>
          </div>
        ))}
      </div>
      {filtered.length === 0 && <p className="text-gray-500 mt-4">لا يوجد إعدادات</p>}
    </div>
  );
}
