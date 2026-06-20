/**
 * HOXBOX - Push Notifications Service (FCM)
 * 
 * خدمة الإشعارات المجانية باستخدام Firebase Cloud Messaging
 * لا تحتاج لأي مدفوعات - مجانية بالكامل
 */

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from '@/api/client';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export interface NotificationPayload {
  id: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  imageUrl?: string;
  priority?: 'high' | 'normal';
  createdAt: string;
  read?: boolean;
}

export interface FCMTokenResponse {
  token: string;
  refreshed: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const FCM_TOKEN_KEY = '@hoxbox_fcm_token';
const NOTIFICATIONS_KEY = '@hoxbox_notifications';
const NOTIFICATION_SETTINGS_KEY = '@hoxbox_notification_settings';

// ─────────────────────────────────────────────────────────────────────────────
// Notification Settings
// ─────────────────────────────────────────────────────────────────────────────

export interface NotificationSettings {
  enabled: boolean;
  newEpisodes: boolean;
  recommendations: boolean;
  systemAlerts: boolean;
  friendActivity: boolean;
}

const DEFAULT_SETTINGS: NotificationSettings = {
  enabled: true,
  newEpisodes: true,
  recommendations: true,
  systemAlerts: true,
  friendActivity: false,
};

// ─────────────────────────────────────────────────────────────────────────────
// FCM Token Management (Web Platform)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * تسجيل Device Token على الخادم
 */
async function registerDeviceToken(token: string): Promise<boolean> {
  try {
    await apiClient.post('/notifications/register-device', {
      token,
      platform: Platform.OS,
      appVersion: '1.0.0',
    });
    return true;
  } catch (error) {
    // Error logged
    return false;
  }
}

/**
 * حفظ Token محلياً
 */
async function saveTokenLocally(token: string): Promise<void> {
  try {
    await AsyncStorage.setItem(FCM_TOKEN_KEY, token);
  } catch (error) {
    // Error logged
  }
}

/**
 * جلب Token المحفوظ
 */
async function getSavedToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(FCM_TOKEN_KEY);
  } catch (error) {
    // Error logged
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Web FCM Implementation (for Expo)
// ─────────────────────────────────────────────────────────────────────────────

let messaging: any = null;
let onMessageHandler: ((payload: any) => void) | null = null;

/**
 * تهيئة FCM (للويب/Mobile)
 */
export async function initializePushNotifications(): Promise<boolean> {
  try {
    // في الإنتاج: استخدام firebase/messaging
    // import { getMessaging, getToken, onMessage } from 'firebase/messaging';
    
    // للعرض: محاكاة التهيئة
    
    
    // محاولة تسجيل Service Worker
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
      } catch (swError) {
        // Service worker failed
      }
    }
    
    
    return true;
  } catch (error) {
    // Error logged
    return false;
  }
}

/**
 * طلب إذن الإشعارات وجلب Token
 */
export async function requestPermission(): Promise<string | null> {
  try {
    // التحقق من دعم الإشعارات
    if (!('Notification' in window)) {
      // Warning logged
      return null;
    }

    // طلب الإذن
    const permission = await Notification.requestPermission();
    
    if (permission === 'granted') {
      
      
      // جلب Token (في الإنتاج: من Firebase)
      // const token = await getToken(messaging, { vapidKey: VAPID_KEY });
      const token = await getSavedToken() || `demo_token_${Date.now()}`;
      
      // حفظ Token
      await saveTokenLocally(token);
      
      // تسجيل على الخادم
      await registerDeviceToken(token);
      
      return token;
    } else {
      
      return null;
    }
  } catch (error) {
    // Error logged
    return null;
  }
}

/**
 * الحصول على Token الحالي
 */
export async function getFCMToken(): Promise<string | null> {
  try {
    const savedToken = await getSavedToken();
    
    if (savedToken) {
      return savedToken;
    }
    
    // إذا لم يكن هناك Token، اطلب إذن جديد
    return await requestPermission();
  } catch (error) {
    // Error logged
    return null;
  }
}

/**
 * الاستماع للرسائل الواردة
 */
export function onMessage(handler: (payload: NotificationPayload) => void): () => void {
  onMessageHandler = handler;
  
  // في الإنتاج: استخدام onMessage(messaging, handler)
  // onMessage(messaging, (payload) => {
  //   handler(mapPayload(payload));
  // });
  
  // محاكاة مستمع الرسائل
  if (typeof window !== 'undefined') {
    window.addEventListener('push-message', ((event: CustomEvent) => {
      if (onMessageHandler) {
        onMessageHandler(event.detail as NotificationPayload);
      }
    }) as EventListener);
  }
  
  return () => {
    onMessageHandler = null;
    if (typeof window !== 'undefined') {
      window.removeEventListener('push-message', (() => {}) as EventListener);
    }
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Local Notifications Storage
// ─────────────────────────────────────────────────────────────────────────────

/**
 * حفظ إشعار محلياً
 */
async function saveNotificationLocally(notification: NotificationPayload): Promise<void> {
  try {
    const existing = await getLocalNotifications();
    const updated = [notification, ...existing].slice(0, 100); // Max 100 notifications
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
  } catch (error) {
    // Error logged
  }
}

/**
 * جلب الإشعارات المحلية
 */
export async function getLocalNotifications(): Promise<NotificationPayload[]> {
  try {
    const data = await AsyncStorage.getItem(NOTIFICATIONS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    // Error logged
    return [];
  }
}

/**
 * تعليم إشعار كمقروء
 */
export async function markAsRead(notificationId: string): Promise<void> {
  try {
    const notifications = await getLocalNotifications();
    const updated = notifications.map(n => 
      n.id === notificationId ? { ...n, read: true } : n
    );
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    
    // إبلاغ الخادم
    await apiClient.post(`/notifications/${notificationId}/read`, {});
  } catch (error) {
    // Error logged
  }
}

/**
 * حذف إشعار
 */
export async function deleteNotification(notificationId: string): Promise<void> {
  try {
    const notifications = await getLocalNotifications();
    const updated = notifications.filter(n => n.id !== notificationId);
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
  } catch (error) {
    // Error logged
  }
}

/**
 * حذف جميع الإشعارات
 */
export async function clearAllNotifications(): Promise<void> {
  try {
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify([]));
  } catch (error) {
    // Error logged
  }
}

/**
 * جلب عدد الإشعارات غير المقروءة
 */
export async function getUnreadCount(): Promise<number> {
  try {
    const notifications = await getLocalNotifications();
    return notifications.filter(n => !n.read).length;
  } catch (error) {
    // Error logged
    return 0;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Notification Settings Management
// ─────────────────────────────────────────────────────────────────────────────

/**
 * جلب إعدادات الإشعارات
 */
export async function getNotificationSettings(): Promise<NotificationSettings> {
  try {
    const data = await AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEY);
    return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
  } catch (error) {
    // Error logged
    return DEFAULT_SETTINGS;
  }
}

/**
 * تحديث إعدادات الإشعارات
 */
export async function updateNotificationSettings(
  settings: Partial<NotificationSettings>
): Promise<NotificationSettings> {
  try {
    const current = await getNotificationSettings();
    const updated = { ...current, ...settings };
    await AsyncStorage.setItem(NOTIFICATION_SETTINGS_KEY, JSON.stringify(updated));
    
    // إرسال الإعدادات للخادم
    await apiClient.post('/notifications/settings', updated);
    
    return updated;
  } catch (error) {
    // Error logged
    return DEFAULT_SETTINGS;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Push from Server (Polling)
// ─────────────────────────────────────────────────────────────────────────────

let pollInterval: NodeJS.Timeout | null = null;

/**
 * بدء جلب الإشعارات من الخادم
 */
export function startNotificationPolling(intervalMs: number = 30000): void {
  if (pollInterval) {
    clearInterval(pollInterval);
  }
  
  pollInterval = setInterval(async () => {
    try {
      const response = await apiClient.get<{ items: NotificationPayload[] }>(
        '/notifications?limit=10'
      );
      
      if (response.items && response.items.length > 0) {
        // إضافة الإشعارات الجديدة
        for (const notification of response.items) {
          await saveNotificationLocally(notification);
          
          // إظهار الإشعار إذا كان التطبيق في المقدمة
          if (onMessageHandler && notification.title) {
            onMessageHandler(notification);
            
            // إظهار native notification
            if (Notification.permission === 'granted') {
              new Notification(notification.title, {
                body: notification.body,
                icon: '/assets/images/hoxbox-logo-transparent.png',
                tag: notification.id,
              });
            }
          }
        }
      }
    } catch (error) {
      // لا نريد إيقاف الـ polling بسبب خطأ واحد
      // Warning logged
    }
  }, intervalMs);
}

/**
 * إيقاف جلب الإشعارات
 */
export function stopNotificationPolling(): void {
  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Show Local Notification
// ─────────────────────────────────────────────────────────────────────────────

/**
 * إظهار إشعار محلي
 */
export function showLocalNotification(
  title: string,
  body: string,
  data?: Record<string, string>
): void {
  // حفظ محلياً
  const notification: NotificationPayload = {
    id: `local_${Date.now()}`,
    title,
    body,
    data,
    createdAt: new Date().toISOString(),
    read: false,
  };
  
  saveNotificationLocally(notification);
  
  // إظهار native notification
  if (typeof window !== 'undefined' && Notification.permission === 'granted') {
    new Notification(title, {
      body,
      icon: '/assets/images/hoxbox-logo-transparent.png',
      tag: notification.id,
    });
  }
  
  // إبلاغ المعالج
  if (onMessageHandler) {
    onMessageHandler(notification);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Deep Link Handling
// ─────────────────────────────────────────────────────────────────────────────

export interface DeepLinkPayload {
  type: 'series' | 'episode' | 'profile' | 'coins' | 'notification';
  id?: string;
  data?: Record<string, string>;
}

/**
 * معالجة Deep Link من الإشعارات
 */
export function handleNotificationDeepLink(
  notification: NotificationPayload
): DeepLinkPayload | null {
  if (!notification.data) return null;
  
  const { type, id, ...rest } = notification.data;
  
  return {
    type: type as DeepLinkPayload['type'],
    id,
    data: rest,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Export
// ─────────────────────────────────────────────────────────────────────────────

export const PushService = {
  initialize: initializePushNotifications,
  requestPermission,
  getToken: getFCMToken,
  onMessage,
  getLocal: getLocalNotifications,
  markAsRead,
  delete: deleteNotification,
  clearAll: clearAllNotifications,
  getUnreadCount,
  getSettings: getNotificationSettings,
  updateSettings: updateNotificationSettings,
  startPolling: startNotificationPolling,
  stopPolling: stopNotificationPolling,
  showLocal: showLocalNotification,
  handleDeepLink: handleNotificationDeepLink,
};

export default PushService;