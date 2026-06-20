import { LiquidButton } from "@/components/ui";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

/**
 * 🎮 Rewards Screen - نظام المكافآت الترفيهية
 * 
 * التطبيق مجاني بالكامل - مشاهدة بدون رسوم
 * العملات نظام ترفيهي للترفيه فقط
 * 
 * 💰 كسب العملات:
 * - مشاهدة الإعلانات (مكافأة)
 * - إنجاز المهام اليومية
 * - تسجيل الدخول اليومي
 * 
 * 💎 استخدام العملات:
 * - فتح الحلقات المميزة (بديل مشاهدة الإعلان)
 * - ترفيه إضافي فقط
 */

export default function RewardsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const rewards = [
    {
      id: "1",
      emoji: "🎬",
      title: "مشاهدة إعلانية",
      description: "شاهد إعلان قصير واحصل على عملات",
      coins: 5,
      action: "ابدأ المشاهدة",
      type: "ad",
    },
    {
      id: "2",
      emoji: "📺",
      title: "إنجاز المهمة اليومية",
      description: "شاهد 3 حلقات اليوم",
      coins: 20,
      action: "عرض التفاصيل",
      type: "task",
      progress: 1,
      total: 3,
    },
    {
      id: "3",
      emoji: "🔔",
      title: "تسجيل الدخول اليومي",
      description: "سجل دخولك اليومي لمكافأة",
      coins: 10,
      action: "تسجيل",
      type: "daily",
    },
    {
      id: "4",
      emoji: "📤",
      title: "دعوة صديق",
      description: "ادعُ صديقك للتطبيق",
      coins: 50,
      action: "دعوة",
      type: "referral",
    },
  ];

  const handleRewardAction = (type: string) => {
    // فتح مشغل الإعلانات أو المهمة
    console.log("Reward action:", type);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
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

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}>
        {/* 🎁 بطاقة الترحيب */}
        <View style={[styles.welcomeCard, { backgroundColor: colors.primary + "20" }]}>
          <Text style={styles.welcomeEmoji}>🎁</Text>
          <View style={styles.welcomeText}>
            <Text style={[styles.welcomeTitle, { color: colors.textPrimary }]}>
              تطبيق مجاني 100%
            </Text>
            <Text style={[styles.welcomeDesc, { color: colors.textSecondary }]}>
              شاهد كل شيء بدون دفع • العملات للترفيه فقط
            </Text>
          </View>
        </View>

        {/* 📋 قائمة المكافآت */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          كسب المزيد من العملات
        </Text>

        {rewards.map((reward) => (
          <View key={reward.id} style={{ position: "relative" }}>
            <TouchableOpacity
              style={[
                styles.rewardCard,
                {
                  backgroundColor: colors.surface1,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => handleRewardAction(reward.type)}
            >
              <Text style={styles.rewardEmoji}>{reward.emoji}</Text>
              <View style={styles.rewardInfo}>
                <Text style={[styles.rewardTitle, { color: colors.textPrimary }]}>
                  {reward.title}
                </Text>
                <Text style={[styles.rewardDesc, { color: colors.textSecondary }]}>
                  {reward.description}
                </Text>
                
                {/* شريط التقدم للمهام */}
                {reward.type === "task" && reward.progress !== undefined && (
                  <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                    <View 
                      style={[
                        styles.progressFill, 
                        { 
                          backgroundColor: colors.primary,
                          width: `${(reward.progress / reward.total) * 100}%`
                        }
                      ]} 
                    />
                  </View>
                )}
              </View>
              <View style={[styles.coinBadge, { backgroundColor: colors.coin + "20" }]}>
                <Text style={[styles.coinText, { color: colors.coin }]}>
                  +{reward.coins}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        ))}

        {/* ℹ️ معلومات مهمة */}
        <View style={[styles.infoCard, { backgroundColor: colors.surface1 }]}>
          <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            💡 تطبيق HOXBOX مجاني بالكامل.{'\n'}
            {'\n'}
            🎬 يمكنك مشاهدة جميع الحلقات مجاناً.{'\n'}
            💰 نظام العملات للترفيه فقط.{'\n'}
            {'\n'}
            🔓 فتح الحلقات المميزة:{'\n'}
            • بمشاهدة إعلان قصير (مجاني){'\n'}
            • أو بإنفاق عملات (ترفيهي)
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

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
  content: { padding: 16, gap: 16 },
  
  // بطاقة الترحيب
  welcomeCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    gap: 12,
  },
  welcomeEmoji: { fontSize: 40 },
  welcomeText: { flex: 1 },
  welcomeTitle: { fontSize: 18, fontWeight: "800", marginBottom: 4 },
  welcomeDesc: { fontSize: 13, lineHeight: 18 },
  
  sectionTitle: { fontSize: 16, fontWeight: "700", marginTop: 8 },
  
  // بطاقة المكافأة
  rewardCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  rewardEmoji: { fontSize: 28 },
  rewardInfo: { flex: 1 },
  rewardTitle: { fontSize: 15, fontWeight: "700", marginBottom: 2 },
  rewardDesc: { fontSize: 12, lineHeight: 16 },
  
  // شريط التقدم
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
  
  // شارة العملات
  coinBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  coinText: { fontSize: 14, fontWeight: "800" },
  
  // معلومات
  infoCard: {
    flexDirection: "row",
    padding: 16,
    borderRadius: 14,
    gap: 10,
    marginTop: 8,
  },
  infoText: { flex: 1, fontSize: 13, lineHeight: 20 },
});
