import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { LiquidButton } from "@/components/ui";

function normalizeArabic(text: string): string {
  return text.trim().replace(/ى/g, "ي");
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signOut, deleteAccount, user } = useAuth();
  const userIp = "—";

  const [signOutModal, setSignOutModal] = useState(false);
  const [signOutLoading, setSignOutLoading] = useState(false);

  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleSignOut = async () => {
    setSignOutLoading(true);
    try {
      await signOut();
      setSignOutModal(false);
      router.replace("/sign-in");
    } finally {
      setSignOutLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (normalizeArabic(deleteConfirmText) !== "حذف حسابي") return;
    setDeleteLoading(true);
    try {
      await deleteAccount();
      setDeleteModal(false);
      setDeleteConfirmText("");
      router.replace("/sign-in");
    } finally {
      setDeleteLoading(false);
    }
  };

  const deleteReady = normalizeArabic(deleteConfirmText) === "حذف حسابي";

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
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>الإعدادات</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}>
        {user && (
          <View style={[styles.accountCard, { backgroundColor: colors.surface1, borderColor: colors.border }]}>
            <View style={[styles.avatarSmall, { backgroundColor: colors.primaryDark }]}>
              <Text style={styles.avatarSmallText}>{user.avatarInitial}</Text>
            </View>
            <View style={styles.accountInfo}>
              <Text style={[styles.accountName, { color: colors.textPrimary }]}>{user.name}</Text>
              <Text style={[styles.accountEmail, { color: colors.textTertiary }]}>{user.email}</Text>
            </View>
            <TouchableOpacity onPress={() => router.push("/edit-profile")}>
              <Ionicons name="pencil-outline" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>
        )}

        <Section title="المحتوى والخصوصية" colors={colors}>
          <MenuItem
            icon="shield-outline"
            label="سياسة الخصوصية"
            colors={colors}
            onPress={() => router.push("/privacy")}
          />
          <MenuItem
            icon="document-text-outline"
            label="الشروط والأحكام"
            colors={colors}
            onPress={() => router.push("/terms")}
            last
          />
        </Section>

        <Section title="معلومات تقنية" colors={colors}>
          <View style={styles.infoRow}>
            <Text style={[styles.infoValue, { color: colors.textTertiary }]}>{userIp}</Text>
            <View style={styles.infoLabel}>
              <Text style={[styles.infoLabelText, { color: colors.textSecondary }]}>عنوان IP الخاص بك</Text>
              <Ionicons name="globe-outline" size={16} color={colors.textTertiary} />
            </View>
          </View>
          <View style={[styles.infoNote, { backgroundColor: `${colors.primary}10` }]}>
            <Ionicons name="information-circle-outline" size={14} color={colors.textTertiary} />
            <Text style={[styles.infoNoteText, { color: colors.textTertiary }]}>
              يُربط سجل مشاهداتك وتقييماتك بعنوان IP لضمان نزاهة البيانات ومنع التلاعب.
            </Text>
          </View>
        </Section>

        <Section title="التواصل" colors={colors}>
          <MenuItem
            icon="call-outline"
            label="رقم التواصل"
            subtitle="01226282928"
            colors={colors}
            onPress={() => {}}
          />
          <MenuItem
            icon="mail-outline"
            label="البريد الإلكتروني"
            subtitle="support@sonday.app"
            colors={colors}
            onPress={() => {}}
            last
          />
        </Section>

        <Section title="معلومات التطبيق" colors={colors}>
          <MenuItem
            icon="phone-portrait-outline"
            label="الإصدار"
            subtitle="1.0.0"
            colors={colors}
            onPress={() => {}}
            last
          />
        </Section>

        <TouchableOpacity
          onPress={() => setSignOutModal(true)}
          style={[styles.signOutBtn, { backgroundColor: colors.surface1, borderColor: colors.border }]}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={[styles.signOutText, { color: colors.error }]}>تسجيل الخروج</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setDeleteModal(true)}
          style={[styles.deleteBtn, { borderColor: colors.error + "40" }]}
        >
          <Ionicons name="trash-outline" size={18} color={colors.error} />
          <Text style={[styles.deleteText, { color: colors.error }]}>حذف الحساب نهائياً</Text>
        </TouchableOpacity>
        <Text style={[styles.deleteNote, { color: colors.textTertiary }]}>
          حذف الحساب يزيل جميع بياناتك الشخصية نهائياً وفقاً لسياسة الخصوصية.
        </Text>
      </ScrollView>

      {/* ── Sign-out confirmation modal ───────────────────────────── */}
      <Modal visible={signOutModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface1, borderColor: colors.border }]}>
            <View style={[styles.modalIconBox, { backgroundColor: `${colors.primary}20` }]}>
              <Ionicons name="log-out-outline" size={40} color={colors.primary} />
            </View>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>تسجيل الخروج</Text>
            <Text style={[styles.modalBody, { color: colors.textSecondary }]}>
              هل تريد تسجيل الخروج من حسابك؟
            </Text>
            <View style={styles.modalBtns}>
              <LiquidButton
                title="إلغاء"
                variant="secondary"
                size="md"
                onPress={() => setSignOutModal(false)}
                style={{ flex: 1 }}
              />
              <LiquidButton
                title={signOutLoading ? "جاري…" : "خروج"}
                variant="primary"
                size="md"
                loading={signOutLoading}
                onPress={handleSignOut}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Delete-account confirmation modal ────────────────────── */}
      <Modal visible={deleteModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface1, borderColor: colors.border }]}>
            <View style={[styles.modalIconBox, { backgroundColor: `${colors.error}20` }]}>
              <Ionicons name="warning" size={40} color={colors.error} />
            </View>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>حذف الحساب نهائياً</Text>
            <Text style={[styles.modalBody, { color: colors.textSecondary }]}>
              هذا الإجراء لا رجعة فيه. سيتم حذف جميع بياناتك وسجل مشاهداتك وعملاتك.
            </Text>
            <Text style={[styles.modalInstruction, { color: colors.textSecondary }]}>
              اكتب{" "}
              <Text style={{ color: colors.error, fontWeight: "800" }}>حذف حسابي</Text>
              {" "}للتأكيد:
            </Text>
            <TextInput
              value={deleteConfirmText}
              onChangeText={setDeleteConfirmText}
              placeholder="اكتب هنا..."
              placeholderTextColor={colors.textTertiary}
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.surface2,
                  borderColor: deleteReady ? colors.error : colors.border,
                  color: colors.textPrimary,
                },
              ]}
              textAlign="right"
              autoCorrect={false}
              autoCapitalize="none"
            />
            <View style={styles.modalBtns}>
              <LiquidButton
                title="إلغاء"
                variant="secondary"
                size="md"
                onPress={() => { setDeleteModal(false); setDeleteConfirmText(""); }}
                style={{ flex: 1 }}
              />
              <LiquidButton
                title={deleteLoading ? "جاري…" : "حذف نهائي"}
                variant="danger"
                size="md"
                loading={deleteLoading}
                disabled={!deleteReady}
                onPress={handleDeleteAccount}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Section({ title, children, colors }: { title: string; children: React.ReactNode; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.textTertiary }]}>{title}</Text>
      <View style={[styles.sectionCard, { backgroundColor: colors.surface1 }]}>{children}</View>
    </View>
  );
}

interface SettingsMenuItemProps {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  subtitle?: string;
  colors: ReturnType<typeof useColors>;
  onPress?: () => void;
  last?: boolean;
  danger?: boolean;
}

function MenuItem({ icon, label, subtitle, colors, onPress, last, danger }: SettingsMenuItemProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.menuItem, !last && { borderBottomWidth: 0.5, borderBottomColor: "rgba(255,255,255,0.06)" }]}
    >
      <View style={styles.menuLeft}>
        <Ionicons name={icon} size={20} color={danger ? colors.error : colors.textSecondary} />
        <View style={styles.menuText}>
          <Text style={[styles.menuLabel, { color: danger ? colors.error : colors.textPrimary }]}>{label}</Text>
          {subtitle && <Text style={[styles.menuSub, { color: colors.textTertiary }]}>{subtitle}</Text>}
        </View>
      </View>
      <Ionicons name="chevron-back" size={18} color={colors.textTertiary} />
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
  content: { padding: 16, gap: 0 },
  accountCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 20,
    gap: 12,
  },
  avatarSmall: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  avatarSmallText: { color: "#ffffff", fontSize: 18, fontWeight: "900" },
  accountInfo: { flex: 1, alignItems: "flex-end" },
  accountName: { fontSize: 15, fontWeight: "700" },
  accountEmail: { fontSize: 12, marginTop: 2 },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 11, fontWeight: "600", textAlign: "right", marginBottom: 8, paddingHorizontal: 4 },
  sectionCard: { borderRadius: 14, overflow: "hidden" },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    paddingHorizontal: 16,
  },
  menuLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  menuText: { alignItems: "flex-end" },
  menuLabel: { fontSize: 14, fontWeight: "600" },
  menuSub: { fontSize: 11, marginTop: 2 },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    paddingHorizontal: 16,
  },
  infoLabel: { flexDirection: "row", alignItems: "center", gap: 8 },
  infoLabelText: { fontSize: 13 },
  infoValue: { fontSize: 12, fontFamily: "monospace" },
  infoNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    paddingHorizontal: 14,
  },
  infoNoteText: { fontSize: 11, lineHeight: 18, flex: 1, textAlign: "right" },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
    marginTop: 8,
  },
  signOutText: { fontSize: 15, fontWeight: "700" },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  deleteText: { fontSize: 14, fontWeight: "600" },
  deleteNote: { fontSize: 11, textAlign: "center", lineHeight: 18 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "flex-end" },
  modalCard: {
    margin: 16,
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
    gap: 14,
    marginBottom: 40,
  },
  modalIconBox: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  modalTitle: { fontSize: 20, fontWeight: "800" },
  modalBody: { fontSize: 14, textAlign: "center", lineHeight: 22 },
  modalInstruction: { fontSize: 13, textAlign: "center" },
  modalInput: {
    width: "100%",
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  modalBtns: { flexDirection: "row", gap: 10, width: "100%" },
  modalCancelBtn: { flex: 1, height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  modalCancelText: { fontSize: 15, fontWeight: "600" },
  modalDeleteBtn: { flex: 1, height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  modalDeleteText: { color: "#000000", fontSize: 15, fontWeight: "700" },
});
