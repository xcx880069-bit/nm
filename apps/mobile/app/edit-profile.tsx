import { Ionicons } from "@expo/vector-icons";
import { LiquidButton } from "@/components/ui";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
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

export default function EditProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) return;
    setLoading(true);
    await updateUser({ name: name.trim(), avatarInitial: name.trim()[0].toUpperCase() });
    setLoading(false);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      router.back();
    }, 800);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-forward" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>تعديل الملف</Text>
        <TouchableOpacity onPress={handleSave} disabled={loading}>
          {loading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Text style={[styles.saveBtn, { color: saved ? colors.success : colors.primary }]}>
              {saved ? "تم!" : "حفظ"}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.avatarSection}>
          <View style={[styles.avatar, { backgroundColor: colors.primaryDark }]}>
            <Text style={styles.avatarText}>{name.trim()[0]?.toUpperCase() ?? "؟"}</Text>
          </View>
          <Text style={[styles.avatarHint, { color: colors.textTertiary }]}>
            الصورة الشخصية
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>الاسم</Text>
            <View style={[styles.inputRow, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
              <Ionicons name="person-outline" size={18} color={colors.textTertiary} />
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="أدخل اسمك"
                placeholderTextColor={colors.textTertiary}
                style={[styles.input, { color: colors.textPrimary }]}
                textAlign="right"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>البريد الإلكتروني</Text>
            <View style={[styles.inputRow, { backgroundColor: colors.surface2, borderColor: colors.border, opacity: 0.6 }]}>
              <Ionicons name="mail-outline" size={18} color={colors.textTertiary} />
              <TextInput
                value={user?.email}
                editable={false}
                style={[styles.input, { color: colors.textTertiary }]}
                textAlign="right"
              />
            </View>
          </View>

          <LiquidButton
            title="حفظ التغييرات"
            variant="primary"
            size="lg"
            loading={loading}
            disabled={loading || !name.trim()}
            onPress={handleSave}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  saveBtn: { fontSize: 15, fontWeight: "700" },
  content: { padding: 24, gap: 24 },
  avatarSection: { alignItems: "center", gap: 12 },
  avatar: { width: 90, height: 90, borderRadius: 45, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 36, fontWeight: "900" },
  avatarHint: { fontSize: 13 },
  form: { gap: 16 },
  inputGroup: { gap: 6 },
  inputLabel: { fontSize: 13, fontWeight: "600", textAlign: "right" },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 52,
    gap: 10,
  },
  input: { flex: 1, fontSize: 14, height: 52 },
  saveButton: { height: 54, borderRadius: 14, alignItems: "center", justifyContent: "center", marginTop: 8 },
  saveButtonText: { color: "#000000", fontSize: 16, fontWeight: "700" },
});
