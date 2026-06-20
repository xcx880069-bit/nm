/**
 * HOXBOX - Notifications Screen
 * 
 * شاشة الإشعارات مع:
 * - قائمة الإشعارات
 * - إعدادات الإشعارات
 * - أنواع الإشعارات
 */

import { LiquidButton } from "@/components/ui";
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Switch,
  RefreshControl,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';

import { useColors } from '@/hooks/useColors';
import { Skeleton as SkeletonLoader } from '@/components/SkeletonLoader';
import { apiClient } from '@/api/client';
import { api } from '@/api/client';

interface Notification {
  id: string;
  type: 'episode' | 'system' | 'promo' | 'coin';
  title: string;
  body: string;
  imageUrl?: string;
  timestamp: number;
  isRead: boolean;
  actionUrl?: string;
}

export default function NotificationsScreen() {
  const colors = useColors();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [settings, setSettings] = useState({
    newEpisodes: true,
    recommendations: true,
    systemAlerts: true,
    coinAlerts: true,
  });
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      try {
        const response = await api.notifications.getAll();
        setNotifications(Array.isArray(response) ? response : response?.items || getMockNotifications());
      } catch {
        setNotifications(getMockNotifications());
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  const handleNotificationPress = (notification: Notification) => {
    // Mark as read
    if (!notification.isRead) {
      markAsRead(notification.id);
    }

    // Navigate based on type
    if (notification.actionUrl) {
      router.push(notification.actionUrl);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await api.notifications.markAsRead(id);
    } catch {}

    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  const markAllAsRead = async () => {
    try {
      await api.notifications.markAllAsRead();
    } catch {}

    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      'حذف الإشعار',
      'هل تريد حذف هذا الإشعار؟',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'حذف',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiClient.delete(`/notifications/${id}`);
            } catch {}
            setNotifications(prev => prev.filter(n => n.id !== id));
          },
        },
      ]
    );
  };

  const handleClearAll = () => {
    Alert.alert(
      'مسح جميع الإشعارات',
      'هل تريد مسح جميع الإشعارات؟',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'مسح',
          style: 'destructive',
          onPress: () => {
            setNotifications([]);
          },
        },
      ]
    );
  };

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'episode':
        return { name: 'play-circle', color: colors.primary };
      case 'coin':
        return { name: 'cash', color: '#FFD700' };
      case 'promo':
        return { name: 'gift', color: '#E91E63' };
      case 'system':
        return { name: 'information-circle', color: colors.secondary };
      default:
        return { name: 'bell', color: colors.primary };
    }
  };

  const formatTime = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'الآن';
    if (minutes < 60) return `منذ ${minutes} دقيقة`;
    if (hours < 24) return `منذ ${hours} ساعة`;
    if (days < 7) return `منذ ${days} يوم`;
    return new Date(timestamp).toLocaleDateString('ar-SA');
  };

  const renderNotificationItem = ({ item }: { item: Notification }) => {
    const icon = getNotificationIcon(item.type);
    
    return (
      <TouchableOpacity
        style={[
          styles.notificationItem,
          { backgroundColor: colors.card },
          !item.isRead && { borderLeftWidth: 3, borderLeftColor: colors.primary },
        ]}
        onPress={() => handleNotificationPress(item)}
        onLongPress={() => handleDelete(item.id)}
      >
        <View style={[styles.iconContainer, { backgroundColor: icon.color + '20' }]}>
          <Ionicons name={icon.name as any} size={24} color={icon.color} />
        </View>
        <View style={styles.notificationContent}>
          <View style={styles.notificationHeader}>
            <Text style={[styles.notificationTitle, { color: colors.foreground }]} numberOfLines={1}>
              {item.title}
            </Text>
            {!item.isRead && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
          </View>
          <Text style={[styles.notificationBody, { color: colors.mutedForeground }]} numberOfLines={2}>
            {item.body}
          </Text>
          <Text style={[styles.notificationTime, { color: colors.mutedForeground }]}>
            {formatTime(item.timestamp)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTitle}>
          <Text style={[styles.title, { color: colors.foreground }]}>الإشعارات</Text>
          {unreadCount > 0 && (
            <View style={[styles.badge, { backgroundColor: colors.primary }]}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => setShowSettings(!showSettings)}
          >
            <Ionicons name="settings-outline" size={24} color={colors.foreground} />
          </TouchableOpacity>
          {unreadCount > 0 && (
            <TouchableOpacity style={styles.headerButton} onPress={markAllAsRead}>
              <Text style={[styles.headerButtonText, { color: colors.primary }]}>قراءة الكل</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Settings Panel */}
      {showSettings && (
        <View style={[styles.settingsPanel, { backgroundColor: colors.card }]}>
          <Text style={[styles.settingsTitle, { color: colors.foreground }]}>
            ⚙️ إعدادات الإشعارات
          </Text>
          
          <View style={styles.settingsItem}>
            <View>
              <Text style={[styles.settingsLabel, { color: colors.foreground }]}>
                🔔 حلقات جديدة
              </Text>
              <Text style={[styles.settingsDesc, { color: colors.mutedForeground }]}>
                إشعار عند صدور حلقة جديدة
              </Text>
            </View>
            <Switch
              value={settings.newEpisodes}
              onValueChange={(v) => setSettings({ ...settings, newEpisodes: v })}
              trackColor={{ true: colors.primary }}
            />
          </View>

          <View style={styles.settingsItem}>
            <View>
              <Text style={[styles.settingsLabel, { color: colors.foreground }]}>
                📊 توصيات
              </Text>
              <Text style={[styles.settingsDesc, { color: colors.mutedForeground }]}>
                توصيات مخصصة لك
              </Text>
            </View>
            <Switch
              value={settings.recommendations}
              onValueChange={(v) => setSettings({ ...settings, recommendations: v })}
              trackColor={{ true: colors.primary }}
            />
          </View>

          <View style={styles.settingsItem}>
            <View>
              <Text style={[styles.settingsLabel, { color: colors.foreground }]}>
                🔧 إشعارات النظام
              </Text>
              <Text style={[styles.settingsDesc, { color: colors.mutedForeground }]}>
                تحديثات وصيانة
              </Text>
            </View>
            <Switch
              value={settings.systemAlerts}
              onValueChange={(v) => setSettings({ ...settings, systemAlerts: v })}
              trackColor={{ true: colors.primary }}
            />
          </View>

          <View style={styles.settingsItem}>
            <View>
              <Text style={[styles.settingsLabel, { color: colors.foreground }]}>
                💰 العملات
              </Text>
              <Text style={[styles.settingsDesc, { color: colors.mutedForeground }]}>
                عروض وهدايا عملات
              </Text>
            </View>
            <Switch
              value={settings.coinAlerts}
              onValueChange={(v) => setSettings({ ...settings, coinAlerts: v })}
              trackColor={{ true: colors.primary }}
            />
          </View>
        </View>
      )}

      {/* Notifications List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          {[1, 2, 3, 4].map((i) => (
            <View key={i} style={styles.skeletonItem}>
              <SkeletonLoader width={48} height={48} borderRadius={24} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <SkeletonLoader height={16} width="60%" />
                <SkeletonLoader height={14} width="90%" style={{ marginTop: 6 }} />
              </View>
            </View>
          ))}
        </View>
      ) : notifications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="notifications-off-outline" size={80} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            لا توجد إشعارات
          </Text>
          <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
            ستظهر الإشعارات هنا عندما يكون لديك جديد
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/discover')}
            style={[{ marginTop: 20, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 }, { backgroundColor: '#FFFFFF' }]}
          >
            <Text style={{ color: '#000000', fontWeight: '700', fontSize: 15 }}>استكشاف المحتوى</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderNotificationItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
          ListFooterComponent={
            <TouchableOpacity style={styles.clearAllButton} onPress={handleClearAll}>
              <Text style={[styles.clearAllText, { color: colors.error }]}>
                🗑️ مسح جميع الإشعارات
              </Text>
            </TouchableOpacity>
          }
        />
      )}
    </View>
  );
}

// Mock notifications
function getMockNotifications(): Notification[] {
  return [
    {
      id: '1',
      type: 'episode',
      title: '🔥 حلقة جديدة متاحة!',
      body: 'الحلقة 15 من "فجر الحرية" متاحة الآن للمشاهدة',
      timestamp: Date.now() - 3600000, // 1 hour ago
      isRead: false,
      actionUrl: '/series-details?id=1',
    },
    {
      id: '2',
      type: 'coin',
      title: '🎁 مكافأتك اليومية!',
      body: 'ادخل الآن واحصل على 50 عملة مجانية',
      timestamp: Date.now() - 7200000, // 2 hours ago
      isRead: false,
    },
    {
      id: '3',
      type: 'promo',
      title: '⚡ عرض خاص!',
      body: 'احصل على ضعف العملات عند أي عملية شراء اليوم',
      timestamp: Date.now() - 86400000, // 1 day ago
      isRead: true,
    },
    {
      id: '4',
      type: 'system',
      title: '🔧 صيانة مجدولة',
      body: 'سيتم إجراء صيانة على الخادم يوم السبت من 2-4 صباحاً',
      timestamp: Date.now() - 172800000, // 2 days ago
      isRead: true,
    },
    {
      id: '5',
      type: 'episode',
      title: '❤️ مسلسل جديد!',
      body: 'شاهد "صرخة القلب" - دراما مشوقة',
      timestamp: Date.now() - 259200000, // 3 days ago
      isRead: true,
      actionUrl: '/series-details?id=2',
    },
  ];
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 60,
  },
  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  headerButton: {
    padding: 8,
  },
  headerButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  settingsPanel: {
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
  },
  settingsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
  },
  settingsItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(128,128,128,0.2)',
  },
  settingsLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  settingsDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  loadingContainer: {
    padding: 16,
    gap: 16,
  },
  skeletonItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  list: {
    padding: 16,
  },
  notificationItem: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    gap: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationContent: {
    flex: 1,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notificationTitle: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  notificationBody: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  notificationTime: {
    fontSize: 11,
    marginTop: 6,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 20,
  },
  emptyDesc: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  clearAllButton: {
    padding: 16,
    alignItems: 'center',
  },
  clearAllText: {
    fontSize: 14,
    fontWeight: '500',
  },
});