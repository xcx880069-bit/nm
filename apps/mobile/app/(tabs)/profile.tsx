import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import { HamburgerButton } from "@/components/ui";

interface UserStats {
  watchedCount: number;
  savedCount: number;
  completedCount: number;
}

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, isAuthenticated, signOut, watchHistory } = useAuth();
  const [userStats, setUserStats] = useState<UserStats>({
    watchedCount: 0,
    savedCount: 0,
    completedCount: 0,
  });
  const [loadingStats, setLoadingStats] = useState(false);

  // Fetch user stats from API
  const fetchUserStats = useCallback(async () => {
    if (!user) return;
    setLoadingStats(true);
    try {
      const statsRes = await api.user?.getStats?.();
      if (statsRes) {
        setUserStats({
          watchedCount: statsRes.watchedCount ?? watchHistory?.length ?? 0,
          savedCount: statsRes.savedCount ?? 0,
          completedCount: statsRes.completedCount ?? watchHistory?.filter((w: any) => w.completed).length ?? 0,
        });
      } else {
        // Fallback to local data
        setUserStats({
          watchedCount: watchHistory?.length ?? 0,
          savedCount: 0,
          completedCount: watchHistory?.filter((w: any) => w.completed).length ?? 0,
        });
      }
    } catch (error) {
      // Fallback to local data
      setUserStats({
        watchedCount: watchHistory?.length ?? 0,
        savedCount: 0,
        completedCount: watchHistory?.filter((w: any) => w.completed).length ?? 0,
      });
    } finally {
      setLoadingStats(false);
    }
  }, [user, watchHistory]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchUserStats();
    }
  }, [isAuthenticated, fetchUserStats]);

  const [confirmSignOut, setConfirmSignOut] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  
  const handleSignOut = async () => {
    if (!confirmSignOut) {
      setConfirmSignOut(true);
      setTimeout(() => setConfirmSignOut(false), 3000);
      return;
    }
    await signOut();
    router.replace("/sign-in");
  };

  if (!isAuthenticated) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: "center", alignItems: "center", gap: 16, paddingTop: insets.top }]}>
        <View style={[styles.guestIcon, { backgroundColor: colors.surface2 }]}>
          <Ionicons name="person-outline" size={52} color={colors.textTertiary} />
        </View>
        <Text style={[styles.guestTitle, { color: colors.textPrimary }]}>ضيف</Text>
        <Text style={[styles.guestSub, { color: colors.textTertiary }]}>
          سجّل دخولك للاستفادة من جميع الميزات
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/sign-in")}
          style={[styles.loginBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.loginBtnText}>تسجيل الدخول</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/sign-up")}>
          <Text style={[styles.registerLink, { color: colors.primary }]}>إنشاء حساب جديد</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <HamburgerButton
          isOpen={menuOpen}
          onPress={() => setMenuOpen(!menuOpen)}
          lineColor={colors.textSecondary}
        />
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>الملف الشخصي</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 100 }]}>
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <LinearGradient
            colors={[colors.primary, colors.primaryDark, "transparent"]}
            style={styles.avatarRing}
          >
            <View style={[styles.avatar, { backgroundColor: colors.primaryDark }]}>
              <Text style={styles.avatarText}>{user?.avatarInitial ?? "؟"}</Text>
              <TouchableOpacity
                onPress={() => router.push("/edit-profile")}
                style={[styles.editBadge, { backgroundColor: colors.primary }]}
              >
                <Ionicons name="pencil" size={12} color="#000000" />
              </TouchableOpacity>
            </View>
          </LinearGradient>
          <Text style={[styles.userName, { color: colors.textPrimary }]}>{user?.name}</Text>
          <Text style={[styles.userEmail, { color: colors.textSecondary }]}>{user?.email}</Text>

          <TouchableOpacity
            onPress={() => router.push("/coins")}
            style={[styles.coinBadge, { backgroundColor: colors.surface2, borderColor: `${colors.coin}50` }]}
          >
            <Ionicons name="cash" size={16} color={colors.coin} />
            <Text style={[styles.coinAmount, { color: colors.coin }]}>{user?.coinBalance}</Text>
            <Text style={[styles.coinLabel, { color: colors.textTertiary }]}>عملة مجانية</Text>
          </TouchableOpacity>
        </View>

        {/* Stats - Fetched from API or calculated from local data */}
        <View style={[styles.statsRow, { backgroundColor: colors.surface1, borderColor: colors.border }]}>
          {loadingStats ? (
            <View style={styles.statsLoading}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : (
            [
              { label: "مشاهد", value: userStats.watchedCount },
              { label: "محفوظة", value: userStats.savedCount },
              { label: "مكتملة", value: userStats.completedCount },
            ].map((stat) => (
              <View key={stat.label} style={styles.stat}>
                <Text style={[styles.statNum, { color: colors.primary }]}>{stat.value}</Text>
                <Text style={[styles.statLabel, { color: colors.textTertiary }]}>{stat.label}</Text>
              </View>
            ))
          )}
        </View>

        {/* Menu */}
        <View style={[styles.menu, { backgroundColor: colors.surface1 }]}>
          <MenuItem icon="person-outline" label="تعديل الملف" colors={colors} onPress={() => router.push("/edit-profile")} />
          <MenuItem icon="cash-outline" label="عملاتي" badge={`${user?.coinBalance}`} colors={colors} onPress={() => router.push("/coins")} last />
        </View>

        <View style={[styles.menu, { backgroundColor: colors.surface1, marginTop: 12 }]}>
          <MenuItem icon="settings-outline" label="الإعدادات" colors={colors} onPress={() => router.push("/settings")} />
          <MenuItem icon="shield-outline" label="سياسة الخصوصية" colors={colors} onPress={() => router.push("/privacy")} />
          <MenuItem icon="document-text-outline" label="الشروط والأحكام" colors={colors} onPress={() => router.push("/terms")} last />
        </View>

        {/* Sign Out */}
        <TouchableOpacity
          onPress={handleSignOut}
          style={[
            styles.signOutBtn,
            confirmSignOut
              ? { borderColor: colors.error, backgroundColor: `${colors.error}15` }
              : { borderColor: `${colors.error}40` },
          ]}
        >
          <Ionicons name="log-out-outline" size={18} color={colors.error} />
          <Text style={[styles.signOutText, { color: colors.error }]}>
            {confirmSignOut ? "اضغط مرة أخرى للتأكيد" : "تسجيل الخروج"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

interface MenuItemProps {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  badge?: string;
  colors: ReturnType<typeof useColors>;
  onPress?: () => void;
  last?: boolean;
}

function MenuItem({ icon, label, badge, colors, onPress, last }: MenuItemProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.menuItem, !last && { borderBottomWidth: 0.5, borderBottomColor: "rgba(255,255,255,0.06)" }]}
    >
      <View style={styles.menuLeft}>
        <Ionicons name={icon} size={20} color={colors.textSecondary} />
        <Text style={[styles.menuLabel, { color: colors.textPrimary }]}>{label}</Text>
      </View>
      <View style={styles.menuRight}>
        {badge && (
          <View style={[styles.menuBadge, { backgroundColor: colors.primary }]}>
            <Text style={styles.menuBadgeText}>{badge}</Text>
          </View>
        )}
        <Ionicons name="chevron-back" size={18} color={colors.textTertiary} />
      </View>
    </TouchableOpacity>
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
  content: { paddingHorizontal: 16, paddingTop: 12 },
  guestIcon: { width: 100, height: 100, borderRadius: 50, alignItems: "center", justifyContent: "center" },
  guestTitle: { fontSize: 22, fontWeight: "800" },
  guestSub: { fontSize: 14, textAlign: "center" },
  loginBtn: { paddingHorizontal: 40, paddingVertical: 14, borderRadius: 14 },
  loginBtnText: { color: "#000000", fontSize: 16, fontWeight: "700" },
  registerLink: { fontSize: 14, fontWeight: "600" },
  avatarSection: { alignItems: "center", gap: 10, marginBottom: 24 },
  avatarRing: { width: 100, height: 100, borderRadius: 50, padding: 3, alignItems: "center", justifyContent: "center" },
  avatar: { width: 90, height: 90, borderRadius: 45, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 36, fontWeight: "900" },
  editBadge: {
    position: "absolute", bottom: 0, right: 0,
    width: 26, height: 26, borderRadius: 13,
    alignItems: "center", justifyContent: "center",
  },
  userName: { fontSize: 20, fontWeight: "800" },
  userEmail: { fontSize: 13 },
  coinBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 100,
    borderWidth: 1,
    gap: 6,
  },
  coinAmount: { fontSize: 16, fontWeight: "800" },
  coinLabel: { fontSize: 12 },
  statsRow: {
    flexDirection: "row",
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
  },
  stat: { flex: 1, alignItems: "center", gap: 4 },
  statsLoading: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 10 },
  statNum: { fontSize: 22, fontWeight: "900" },
  statLabel: { fontSize: 12 },
  menu: { borderRadius: 14, overflow: "hidden" },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    paddingHorizontal: 16,
  },
  menuLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  menuLabel: { fontSize: 15, fontWeight: "600" },
  menuRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  menuBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 100 },
  menuBadgeText: { color: "#000000", fontSize: 11, fontWeight: "700" },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 16,
    marginBottom: 8,
  },
  signOutText: { fontSize: 15, fontWeight: "600" },
});
