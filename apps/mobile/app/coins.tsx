import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { api } from "@/api/client";
import { LiquidButton } from "@/components/ui";

// Coin values match backend COIN_VALUES: daily=25, watch=100, ad=50, share=5
const EARN_METHODS = [
  { icon: "flame" as const, label: "مكافأة يومية", coins: "+25", hint: "كل يوم", color: "#FFFFFF", action: "daily" },
  { icon: "play-circle" as const, label: "أكمل حلقة", coins: "+100", hint: "≥80% مشاهدة", color: "#A0A0A0", action: null },
  { icon: "tv" as const, label: "شاهد إعلاناً", coins: "+50", hint: "حتى 5 / يوم", color: "#CCCCCC", action: null },
  { icon: "share-social" as const, label: "شارك مقطعاً", coins: "+5", hint: "لكل مشاركة", color: "#22C55E", action: null },
];

export default function CoinsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, claimDailyBonus } = useAuth();

  const [transactions, setTransactions] = useState<any[]>([]);
  const [loadingTx, setLoadingTx] = useState(true);
  const [claimingDaily, setClaimingDaily] = useState(false);

  // Fetch transactions from API
  useEffect(() => {
    api.coins.getTransactions()
      .then((res: any) => setTransactions(res?.transactions || res?.items || []))
      .catch(() => setTransactions([]))
      .finally(() => setLoadingTx(false));
  }, []);

  // Refresh user balance after claim
  const refreshBalance = useCallback(async () => {
    try {
      const balanceRes = await api.coins?.getBalance?.();
      if (balanceRes?.balance !== undefined) {
        // Balance is updated through AuthContext
      }
    } catch (e) {
      // Ignore balance refresh errors
    }
  }, []);

  // Handle daily bonus claim with proper API call
  const handleDailyBonus = useCallback(async () => {
    if (!user) {
      Alert.alert("تنبيه", "يجب تسجيل الدخول أولاً", [
        { text: "تسجيل الدخول", onPress: () => router.push("/sign-in") },
        { text: "إلغاء", style: "cancel" },
      ]);
      return;
    }

    setClaimingDaily(true);
    try {
      const result = await claimDailyBonus();
      if (result.success) {
        Alert.alert("🎉 أحسنت!", `تم جمع +25 عملة!\nرصيدك الحالي: ${result.coins} عملة`);
        // Refresh transactions list
        setLoadingTx(true);
        api.coins?.getTransactions?.()
          .then((res: any) => setTransactions(res?.transactions || res || []))
          .catch(() => {})
          .finally(() => setLoadingTx(false));
      } else {
        Alert.alert("تنبيه", result.error || "فشل جمع المكافأة اليومية");
      }
    } catch (error) {
      Alert.alert("خطأ", "حدث خطأ أثناء جمع المكافأة");
    } finally {
      setClaimingDaily(false);
    }
  }, [user, claimDailyBonus]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-forward" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>المكافآت</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Balance Card — Cinematic Gradient */}
        <LinearGradient
          colors={["#3730a3", "#1e1b4b", "#0f0e2e"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.balanceCard}
        >
          <View style={styles.balanceBg} />
          <View style={styles.balanceBgSmall} />
          <Text style={[styles.balanceLabel, { color: "rgba(255,255,255,0.6)" }]}>رصيدك الحالي</Text>
          <View style={styles.balanceRow}>
            <Text style={[styles.balanceCurrency, { color: "rgba(255,255,255,0.5)" }]}>عملة</Text>
            <Text style={[styles.balanceNum, { color: colors.coin }]}>{user?.coinBalance ?? 0}</Text>
            <Ionicons name="cash" size={40} color={colors.coin} style={{ opacity: 0.9 }} />
          </View>
          <View style={styles.balanceDivider} />
          <Text style={[styles.balanceNote, { color: "rgba(255,255,255,0.45)" }]}>
            ✦ العملات مجانية تماماً — اكسبها بالمشاهدة
          </Text>
        </LinearGradient>

        {/* Free label */}
        <View style={[styles.freeNotice, { backgroundColor: `${colors.success}15`, borderColor: `${colors.success}40` }]}>
          <Ionicons name="checkmark-circle" size={18} color={colors.success} />
          <Text style={[styles.freeNoticeText, { color: colors.success }]}>
            جميع العملات مجانية 100% — اكسبها بالمشاهدة والتفاعل
          </Text>
        </View>

        {/* Earn Methods */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>طرق كسب العملات</Text>
        <View style={styles.earnGrid}>
          {EARN_METHODS.map((m) => (
            <TouchableOpacity
              key={m.label}
              style={[styles.earnCard, { backgroundColor: colors.surface1, borderColor: colors.border }]}
            >
              <View style={[styles.earnIconBox, { backgroundColor: `${m.color}20` }]}>
                <Ionicons name={m.icon} size={24} color={m.color} />
              </View>
              <Text style={[styles.earnCoins, { color: colors.coin }]}>{m.coins}</Text>
              <Text style={[styles.earnLabel, { color: colors.textPrimary }]}>{m.label}</Text>
              <Text style={[styles.earnHint, { color: colors.textTertiary }]}>{m.hint}</Text>
              {m.action === "daily" && (
                <LiquidButton
                  title={claimingDaily ? "جاري..." : "اجمع"}
                  variant="primary"
                  size="sm"
                  loading={claimingDaily}
                  onPress={handleDailyBonus}
                  disabled={!user}
                  fullWidth={false}
                  style={{ marginTop: 8 }}
                />
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Transactions */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>آخر المعاملات</Text>
        {loadingTx ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 16 }} />
        ) : transactions.map((tx) => (
          <View key={tx.id} style={[styles.txCard, { backgroundColor: colors.surface1, borderColor: colors.border }]}>
            <View style={[styles.txIcon, {
              backgroundColor: `${tx.type === "credit" ? colors.success : colors.primary}20`
            }]}>
              <Ionicons
                name={tx.type === "credit" ? "arrow-down-circle" : "play-circle"}
                size={20}
                color={tx.type === "credit" ? colors.success : colors.primary}
              />
            </View>
            <View style={styles.txInfo}>
              <Text style={[styles.txDesc, { color: colors.textPrimary }]}>{tx.description}</Text>
              <Text style={[styles.txDate, { color: colors.textTertiary }]}>{tx.date}</Text>
            </View>
            <Text style={[styles.txAmount, {
              color: tx.type === "credit" ? colors.success : colors.textSecondary
            }]}>
              {tx.type === "credit" ? "+" : "-"}{Math.abs(tx.amount)}
            </Text>
          </View>
        ))}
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
  balanceCard: { padding: 28, borderRadius: 24, gap: 10, overflow: "hidden" },
  balanceBg: {
    position: "absolute", top: -50, right: -50,
    width: 180, height: 180, borderRadius: 90,
    backgroundColor: "rgba(255,255,255,0.07)",
  },
  balanceBgSmall: {
    position: "absolute", bottom: -30, left: -20,
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  balanceDivider: {
    height: 1, backgroundColor: "rgba(255,255,255,0.1)", marginVertical: 2,
  },
  balanceLabel: { fontSize: 13, textAlign: "right" },
  balanceRow: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 10 },
  balanceCurrency: { fontSize: 16, fontWeight: "500" },
  balanceNum: { fontSize: 52, fontWeight: "900", lineHeight: 60 },
  balanceNote: { fontSize: 11, textAlign: "right" },
  freeNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  freeNoticeText: { fontSize: 13, fontWeight: "600", flex: 1, textAlign: "right" },
  sectionTitle: { fontSize: 16, fontWeight: "700", textAlign: "right" },
  earnGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  earnCard: {
    width: "47%",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 5,
    alignItems: "flex-end",
  },
  earnIconBox: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  earnCoins: { fontSize: 18, fontWeight: "900", marginTop: 4 },
  earnLabel: { fontSize: 13, fontWeight: "700", textAlign: "right" },
  earnHint: { fontSize: 11, textAlign: "right" },
  claimBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 100, marginTop: 4 },
  claimText: { color: "#000000", fontSize: 11, fontWeight: "700" },
  txCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  txIcon: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  txInfo: { flex: 1, alignItems: "flex-end", gap: 3 },
  txDesc: { fontSize: 13, fontWeight: "600", textAlign: "right" },
  txDate: { fontSize: 11 },
  txAmount: { fontSize: 15, fontWeight: "800" },
});
