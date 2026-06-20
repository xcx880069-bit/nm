/**
 * ╔═══════════════════════════════════════════════════════════════════════════════════╗
 * ║                      💰 نظام المكافآت الترفيهية المحكم                               ║
 * ║                                                                                   ║
 * ║  🎯 تطبيق مجاني 100% - العملات للترفيه فقط                                        ║
 * ║  🔐 نظام Anti-Fraud متكامل                                                        ║
 * ║  📊 واجهة مستخدم سلسة                                                             ║
 * ╚═══════════════════════════════════════════════════════════════════════════════════╝
 */

import { LiquidButton } from "@/components/ui";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { api } from "@/api/client";
import { AdService } from "@/services/AdService";

/**
 * ═══════════════════════════════════════════════════════════════════════════════════
 *                              📊 ثوابت النظام
 * ═══════════════════════════════════════════════════════════════════════════════════
 */

const COIN_LIMITS = {
  AD_WATCH: {
    COINS: 5,
    MAX_DAILY: 10,
    COOLDOWN_MINUTES: 30,
  },
  DAILY_BONUS: {
    BASE: 10,
    STREAK_BONUS_PER_DAY: 2,
    MAX_STREAK_DAYS: 7,
  },
  EPISODE_WATCH: {
    COINS: 3,
    MAX_DAILY: 5,
    MIN_PROGRESS: 80,
  },
};

const ACHIEVEMENTS = [
  { id: "first_watch", name: "المشاهدة الأولى", icon: "🎬", coins: 5, requirement: 1, type: "watch" },
  { id: "watch_10", name: "مشاهد نشيط", icon: "🔥", coins: 20, requirement: 10, type: "watch" },
  { id: "streak_3", name: "ثلاثة أيام متتالية", icon: "🎯", coins: 10, requirement: 3, type: "streak" },
  { id: "streak_7", name: "أسبوع كامل", icon: "💪", coins: 25, requirement: 7, type: "streak" },
  { id: "share_first", name: "شاركنا الحب", icon: "📤", coins: 5, requirement: 1, type: "share" },
  { id: "watch_50", name: "محترف مشاهدة", icon: "⭐", coins: 50, requirement: 50, type: "watch", secret: true },
];

/**
 * ═══════════════════════════════════════════════════════════════════════════════════
 *                              🧩 المكونات المساعدة
 * ═══════════════════════════════════════════════════════════════════════════════════
 */

// بطاقة الرصيد
const BalanceCard = ({ balance, streak }: { balance: number; streak: number }) => {
  const colors = useColors();

  return (
    <LinearGradient
      colors={["#3730a3", "#1e1b4b", "#0f0e2e"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.balanceCard}
    >
      <View style={styles.balanceBg} />
      <View style={styles.balanceBgSmall} />

      <Text style={styles.balanceLabel}>رصيدك الترفيهي</Text>

      <View style={styles.balanceRow}>
        <Text style={styles.balanceCurrency}>عملة</Text>
        <Text style={[styles.balanceNum, { color: colors.coin }]}>{balance.toLocaleString()}</Text>
        <Ionicons name="cash" size={40} color={colors.coin} style={{ opacity: 0.9 }} />
      </View>

      <View style={styles.balanceDivider} />

      <View style={styles.streakRow}>
        <Ionicons name="flame" size={16} color="#FF6B35" />
        <Text style={styles.streakText}>سلسلة: {streak} أيام</Text>
        <View style={styles.streakBadge}>
          <Text style={styles.streakBadgeText}>
            {streak >= 7 ? "🏆" : streak >= 3 ? "💪" : "🎯"}
          </Text>
        </View>
      </View>
    </LinearGradient>
  );
};

// بطاقة المكافأة
const RewardCard = ({
  reward,
  onClaim,
  disabled,
  loading,
}: {
  reward: any;
  onClaim: () => void;
  disabled: boolean;
  loading: boolean;
}) => {
  const colors = useColors();
  const [scale] = useState(new Animated.Value(1));

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.95, duration: 100, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
    onClaim();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[
          styles.rewardCard,
          {
            backgroundColor: colors.surface1,
            borderColor: disabled ? colors.border : colors.primary,
            opacity: disabled ? 0.5 : 1,
          },
        ]}
        onPress={handlePress}
        disabled={disabled || loading}
        activeOpacity={0.8}
      >
        <Text style={styles.rewardIcon}>{reward.icon}</Text>

        <View style={styles.rewardInfo}>
          <Text style={[styles.rewardTitle, { color: colors.textPrimary }]}>
            {reward.title}
          </Text>
          <Text style={[styles.rewardDesc, { color: colors.textSecondary }]}>
            {reward.description}
          </Text>
          
          {reward.progress !== undefined && (
            <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: colors.primary,
                    width: `${Math.min((reward.progress / reward.target) * 100, 100)}%`,
                  },
                ]}
              />
            </View>
          )}
        </View>

        <View style={[styles.coinBadge, { backgroundColor: colors.coin + "20" }]}>
          {loading ? (
            <ActivityIndicator size="small" color={colors.coin} />
          ) : (
            <Text style={[styles.coinText, { color: colors.coin }]}>+{reward.coins}</Text>
          )}
        </View>

        {!disabled && !loading && (
          <View style={[styles.claimBadge, { backgroundColor: colors.primary }]}>
            <Text style={styles.claimText}>احصل</Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

// بطاقة المهمة اليومية
const TaskCard = ({ task, onComplete }: { task: any; onComplete: () => void }) => {
  const colors = useColors();
  const isComplete = task.progress >= task.target;

  return (
    <View
      style={[
        styles.taskCard,
        {
          backgroundColor: colors.surface1,
          borderColor: isComplete ? colors.success : colors.border,
        },
      ]}
    >
      <View style={styles.taskIcon}>
        <Text style={styles.taskEmoji}>{task.icon}</Text>
      </View>

      <View style={styles.taskInfo}>
        <Text style={[styles.taskTitle, { color: colors.textPrimary }]}>
          {task.title}
        </Text>
        <Text style={[styles.taskDesc, { color: colors.textSecondary }]}>
          {task.description}
        </Text>
        
        <View style={styles.taskProgress}>
          <View style={[styles.progressBar, { backgroundColor: colors.border, marginTop: 8 }]}>
            <View
              style={[
                styles.progressFill,
                {
                  backgroundColor: isComplete ? colors.success : colors.primary,
                  width: `${Math.min((task.progress / task.target) * 100, 100)}%`,
                },
              ]}
            />
          </View>
          <Text style={[styles.progressText, { color: colors.textTertiary }]}>
            {task.progress}/{task.target}
          </Text>
        </View>
      </View>

      <View style={[styles.taskReward, { backgroundColor: colors.coin + "15" }]}>
        <Text style={[styles.taskRewardText, { color: colors.coin }]}>+{task.reward}</Text>
      </View>
    </View>
  );
};

/**
 * ═══════════════════════════════════════════════════════════════════════════════════
 *                              📱 الشاشة الرئيسية
 * ═══════════════════════════════════════════════════════════════════════════════════
 */

export default function RewardsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  // ═══════════════════════════════════════════════════════════
  // 🔄 حالة التطبيق
  // ═══════════════════════════════════════════════════════════

  const [loading, setLoading] = useState(true);
  const [balance, setBalance] = useState(0);
  const [streak, setStreak] = useState(0);
  const [adsWatchedToday, setAdsWatchedToday] = useState(0);
  const [dailyBonusClaimed, setDailyBonusClaimed] = useState(false);
  const [loadingReward, setLoadingReward] = useState<string | null>(null);
  
  // ═══════════════════════════════════════════════════════════
  // 📋 المهام والمكافآت
  // ═══════════════════════════════════════════════════════════

  const [activeTab, setActiveTab] = useState<"rewards" | "tasks" | "achievements">("rewards");

  const rewards = [
    {
      id: "daily",
      icon: "🎁",
      title: "مكافأة يومية",
      description: dailyBonusClaimed 
        ? "✓ تم جمع مكافأتك اليوم" 
        : "سجل دخولك اليومي",
      coins: calculateDailyBonus(streak),
      action: "daily",
      claimed: dailyBonusClaimed,
    },
    {
      id: "ad",
      icon: "📺",
      title: "مشاهدة إعلانية",
      description: `${adsWatchedToday}/${COIN_LIMITS.AD_WATCH.MAX_DAILY} إعلانات اليوم`,
      coins: COIN_LIMITS.AD_WATCH.COINS,
      action: "ad",
      progress: adsWatchedToday,
      target: COIN_LIMITS.AD_WATCH.MAX_DAILY,
      disabled: adsWatchedToday >= COIN_LIMITS.AD_WATCH.MAX_DAILY,
    },
    {
      id: "episode",
      icon: "🎬",
      title: "شاهد حلقة",
      description: "أكمل 80% من الحلقة",
      coins: COIN_LIMITS.EPISODE_WATCH.COINS,
      action: "episode",
    },
    {
      id: "referral",
      icon: "📤",
      title: "دعوة صديق",
      description: "ادعُ صديقك للتطبيق",
      coins: 20,
      action: "referral",
    },
  ];

  const tasks = [
    {
      id: "watch_3",
      icon: "📺",
      title: "شاهد 3 حلقات",
      description: "أكمل مشاهدة 3 حلقات اليوم",
      progress: 1,
      target: 3,
      reward: 15,
    },
    {
      id: "watch_30",
      icon: "⏱️",
      title: "شاهد 30 دقيقة",
      description: "اجمع 30 دقيقة مشاهدة",
      progress: 15,
      target: 30,
      reward: 10,
    },
    {
      id: "share",
      icon: "📤",
      title: "شارك محتوى",
      description: "شارك مقطعاً من المسلسلات",
      progress: 0,
      target: 1,
      reward: 5,
    },
    {
      id: "ads_3",
      icon: "📺",
      title: "شاهد 3 إعلانات",
      description: "ادعم التطبيق بمشاهدة إعلانات",
      progress: adsWatchedToday,
      target: 3,
      reward: 10,
    },
  ];

  // ═══════════════════════════════════════════════════════════
  // 📡 جلب البيانات
  // ═══════════════════════════════════════════════════════════

  const fetchData = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // جلب الملف الشخصي
      const profileRes = await api.get("/coins/profile");
      if (profileRes.data) {
        setBalance(profileRes.data.balance || 0);
        setStreak(profileRes.data.stats?.currentStreak || 0);
        setAdsWatchedToday(profileRes.data.limits?.adsWatchedToday || 0);
        setDailyBonusClaimed(profileRes.data.limits?.lastDailyBonusAt 
          ? isToday(new Date(profileRes.data.limits.lastDailyBonusAt))
          : false
        );
      }
    } catch (error) {
      console.log("Error fetching rewards data:", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ═══════════════════════════════════════════════════════════
  // 🎯 الإجراءات
  // ═══════════════════════════════════════════════════════════

  const handleDailyBonus = async () => {
    if (dailyBonusClaimed) {
      Alert.alert("تم جمعها", "لقد جمعت مكافأتك اليومية بالفعل!");
      return;
    }

    setLoadingReward("daily");
    try {
      const res = await api.post("/coins/daily-bonus");
      if (res.data?.success) {
        setBalance(prev => prev + res.data.coins);
        setStreak(prev => prev + 1);
        setDailyBonusClaimed(true);
        Alert.alert(
          "🎉 أحسنت!",
          `جمعت ${res.data.coins} عملة!\nسلسلتك: ${res.data.streak} أيام`
        );
      } else {
        Alert.alert("تنبيه", res.data?.error || "فشل جمع المكافأة");
      }
    } catch (error: any) {
      Alert.alert("خطأ", error?.response?.data?.message || "حدث خطأ");
    } finally {
      setLoadingReward(null);
    }
  };

  const handleWatchAd = async () => {
    if (adsWatchedToday >= COIN_LIMITS.AD_WATCH.MAX_DAILY) {
      Alert.alert("اكتملت", "وصلت للحد الأقصى من الإعلانات اليومية.\nتزود غداً!");
      return;
    }

    setLoadingReward("ad");
    
    try {
      // استخدام AdService الحقيقي لمشاهدة الإعلان
      const adService = AdService.getInstance();
      const result = await adService.watchRewardedAd();
      
      if (result.success && result.coinsEarned) {
        // إرسال النتيجة للخادم للتحقق
        const res = await api.post("/ads/complete", {
          adWatchId: result.adWatchId,
          watchDurationMs: result.watchDurationMs || 25000,
        });
        
        if (res.success) {
          setBalance(prev => prev + (res.coins || COIN_LIMITS.AD_WATCH.COINS));
          setAdsWatchedToday(prev => prev + 1);
          Alert.alert("💰", `جمعت ${res.coins || COIN_LIMITS.AD_WATCH.COINS} عملة!`);
        }
      } else {
        Alert.alert("تنبيه", result.error || "فشل مشاهدة الإعلان");
      }
    } catch (error: any) {
      Alert.alert("خطأ", error?.response?.data?.message || "حدث خطأ أثناء مشاهدة الإعلان");
    } finally {
      setLoadingReward(null);
    }
  };

  const handleReferral = () => {
    Alert.alert(
      "📤 دعوة صديق",
      "شارك هذا الرابط مع صديقك:",
      [
        { text: "نسخ الرابط", onPress: () => {} },
        { text: "إلغاء", style: "cancel" },
      ]
    );
  };

  const handleShare = async () => {
    try {
      // فتح شاشة المشاركة
      const result = await Linking.openURL("mailto:?subject=جرب تطبيق HOXBOX&body=جرب تطبيق HOXBOX المجاني!");
      if (result) {
        Alert.alert("✅", "شكراً لمشاركة تطبيق HOXBOX!");
      }
    } catch (error) {
      console.log("Share error:", error);
    }
  };

  // ═══════════════════════════════════════════════════════════
  // 🖥️ العرض
  // ═══════════════════════════════════════════════════════════

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <LiquidButton
          mode="icon"
          icon="arrow-back"
          size={44}
          lineColor={colors.textPrimary}
          onPress={() => router.back()}
        />
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>المكافآت</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Free Banner */}
      <View style={[styles.freeBanner, { backgroundColor: colors.success + "15" }]}>
        <Ionicons name="checkmark-circle" size={20} color={colors.success} />
        <Text style={[styles.freeBannerText, { color: colors.success }]}>
          تطبيق مجاني 100% • العملات للترفيه فقط
        </Text>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}>
        {/* Balance Card */}
        <BalanceCard balance={balance} streak={streak} />

        {/* Tabs */}
        <View style={[styles.tabBar, { backgroundColor: colors.surface1 }]}>
          {[
            { key: "rewards", label: "المكافآت", icon: "gift" },
            { key: "tasks", label: "المهام", icon: "list" },
            { key: "achievements", label: "الإنجازات", icon: "trophy" },
          ].map((tab) => (
            <LiquidButton
              key={tab.key}
              mode="button"
              size={80}
              lineColor={activeTab === tab.key ? colors.primary : colors.textSecondary}
              onPress={() => setActiveTab(tab.key as any)}
            >
              <Ionicons
                name={tab.icon as any}
                size={18}
                color={activeTab === tab.key ? colors.primary : colors.textSecondary}
              />
              <Text
                style={[
                  styles.tabText,
                  { color: activeTab === tab.key ? colors.primary : colors.textSecondary },
                ]}
              >
                {tab.label}
              </Text>
            </LiquidButton>
          ))}
        </View>

        {/* Rewards Tab */}
        {activeTab === "rewards" && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              كسب العملات مجاناً
            </Text>

            {rewards.map((reward) => (
              <RewardCard
                key={reward.id}
                reward={reward}
                onClaim={() => {
                  if (reward.action === "daily") handleDailyBonus();
                  else if (reward.action === "ad") handleWatchAd();
                  else if (reward.action === "referral") handleReferral();
                }}
                disabled={reward.disabled || reward.claimed}
                loading={loadingReward === reward.action}
              />
            ))}
          </View>
        )}

        {/* Tasks Tab */}
        {activeTab === "tasks" && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              مهام اليوم
            </Text>

            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} onComplete={() => {}} />
            ))}

            <View style={[styles.tasksReset, { backgroundColor: colors.surface1 }]}>
              <Ionicons name="time-outline" size={16} color={colors.textTertiary} />
              <Text style={[styles.tasksResetText, { color: colors.textTertiary }]}>
                تعيد المهام يومياً الساعة 12 منتصف الليل
              </Text>
            </View>
          </View>
        )}

        {/* Achievements Tab */}
        {activeTab === "achievements" && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              إنجازاتك
            </Text>

            {ACHIEVEMENTS.map((achievement) => (
              <View
                key={achievement.id}
                style={[
                  styles.achievementCard,
                  { backgroundColor: colors.surface1, borderColor: colors.border },
                ]}
              >
                <Text style={styles.achievementIcon}>
                  {achievement.secret ? "🔒" : achievement.icon}
                </Text>
                <View style={styles.achievementInfo}>
                  <Text style={[styles.achievementName, { color: colors.textPrimary }]}>
                    {achievement.secret ? "???" : achievement.name}
                  </Text>
                  <Text style={[styles.achievementDesc, { color: colors.textSecondary }]}>
                    {achievement.secret ? "أنجز مهمة سرية" : achievement.description}
                  </Text>
                </View>
                <View style={[styles.achievementReward, { backgroundColor: colors.coin + "15" }]}>
                  <Text style={[styles.achievementRewardText, { color: colors.coin }]}>
                    +{achievement.coins}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Info Card */}
        <View style={[styles.infoCard, { backgroundColor: colors.surface1 }]}>
          <Ionicons name="information-circle" size={20} color={colors.primary} />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            💡 تطبيق HOXBOX مجاني بالكامل.{'\n'}
            {'\n'}
            🎬 شاهد جميع الحلقات مجاناً.{'\n'}
            💰 كسب العملات بالمشاهدة والتفاعل.{'\n'}
            {'\n'}
            🔓 فتح الحلقات المميزة:{'\n'}
            • 🎬 مشاهدة إعلان (مجاني){'\n'}
            • 💰 عملات ترفيهية
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

/**
 * ═══════════════════════════════════════════════════════════════════════════════════
 *                              🔧 دوال مساعدة
 * ═══════════════════════════════════════════════════════════════════════════════════
 */

function calculateDailyBonus(streak: number): number {
  const bonus = COIN_LIMITS.DAILY_BONUS;
  const days = Math.min(streak, bonus.MAX_STREAK_DAYS);
  return bonus.BASE + (days - 1) * bonus.STREAK_BONUS_PER_DAY;
}

function isToday(date: Date): boolean {
  const today = new Date();
  return date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();
}

/**
 * ═══════════════════════════════════════════════════════════════════════════════════
 *                              🎨 الأنماط
 * ═══════════════════════════════════════════════════════════════════════════════════
 */

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerTitle: { fontSize: 18, fontWeight: "800" },

  freeBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 8,
  },
  freeBannerText: { fontSize: 13, fontWeight: "600" },

  content: { padding: 16, gap: 16 },

  // Balance Card
  balanceCard: {
    padding: 24,
    borderRadius: 24,
    overflow: "hidden",
  },
  balanceBg: {
    position: "absolute",
    top: -50,
    right: -50,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(255,255,255,0.07)",
  },
  balanceBgSmall: {
    position: "absolute",
    bottom: -30,
    left: -20,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  balanceLabel: {
    fontSize: 13,
    color: "rgba(255,255,255,0.6)",
    textAlign: "right",
  },
  balanceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 10,
    marginVertical: 8,
  },
  balanceCurrency: { fontSize: 16, color: "rgba(255,255,255,0.5)" },
  balanceNum: { fontSize: 48, fontWeight: "900" },
  balanceDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.1)",
    marginVertical: 8,
  },
  streakRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  streakText: { fontSize: 13, color: "rgba(255,255,255,0.7)" },
  streakBadge: {
    marginLeft: 4,
  },
  streakBadgeText: { fontSize: 16 },

  // Tabs
  tabBar: {
    flexDirection: "row",
    borderRadius: 14,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  tabText: { fontSize: 13, fontWeight: "600" },

  // Section
  section: { gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: "700", marginBottom: 4 },

  // Reward Card
  rewardCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  rewardIcon: { fontSize: 32 },
  rewardInfo: { flex: 1 },
  rewardTitle: { fontSize: 15, fontWeight: "700", marginBottom: 2 },
  rewardDesc: { fontSize: 12 },
  
  progressBar: {
    height: 4,
    borderRadius: 2,
    marginTop: 8,
    width: "100%",
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
  },

  coinBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  coinText: { fontSize: 14, fontWeight: "800" },
  claimBadge: {
    position: "absolute",
    bottom: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  claimText: { color: "#000", fontSize: 10, fontWeight: "700" },

  // Task Card
  taskCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  taskIcon: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  taskEmoji: { fontSize: 28 },
  taskInfo: { flex: 1 },
  taskTitle: { fontSize: 14, fontWeight: "700" },
  taskDesc: { fontSize: 12, marginTop: 2 },
  taskProgress: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  progressText: { fontSize: 11 },
  taskReward: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  taskRewardText: { fontSize: 14, fontWeight: "800" },

  tasksReset: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    borderRadius: 10,
    gap: 6,
    marginTop: 8,
  },
  tasksResetText: { fontSize: 12 },

  // Achievement Card
  achievementCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  achievementIcon: { fontSize: 28 },
  achievementInfo: { flex: 1 },
  achievementName: { fontSize: 14, fontWeight: "700" },
  achievementDesc: { fontSize: 12, marginTop: 2 },
  achievementReward: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  achievementRewardText: { fontSize: 14, fontWeight: "800" },

  // Info Card
  infoCard: {
    flexDirection: "row",
    padding: 16,
    borderRadius: 14,
    gap: 10,
    marginTop: 8,
  },
  infoText: { flex: 1, fontSize: 13, lineHeight: 20 },
});
