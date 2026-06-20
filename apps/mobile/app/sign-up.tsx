import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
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
import { LiquidButton } from "@/components/ui";

export default function SignUpScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [obscure, setObscure] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSignUp = async () => {
    if (!name.trim()) { setError("الاسم مطلوب"); return; }
    if (!email.includes("@")) { setError("بريد إلكتروني غير صالح"); return; }
    if (password.length < 12) { setError("كلمة المرور يجب أن تكون 12 حرفاً على الأقل"); return; }
    if (password !== confirm) { setError("كلمتا المرور غير متطابقتين"); return; }
    setLoading(true);
    setError("");
    const result = await signUp(name, email.trim(), password);
    setLoading(false);
    if (result.success) {
      router.replace("/verify-otp");
    } else {
      setError(result.error ?? "فشل إنشاء الحساب");
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-forward" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>إنشاء حساب جديد</Text>
        <Text style={styles.subtitle}>انضم إلينا مجاناً</Text>

        <View style={styles.form}>
          {[
            { label: "الاسم", value: name, setter: setName, icon: "person-outline", type: "default", secure: false },
            { label: "البريد الإلكتروني", value: email, setter: setEmail, icon: "mail-outline", type: "email-address", secure: false },
            { label: "كلمة المرور", value: password, setter: setPassword, icon: "lock-closed-outline", type: "default", secure: obscure },
            { label: "تأكيد كلمة المرور", value: confirm, setter: setConfirm, icon: "lock-closed-outline", type: "default", secure: obscure },
          ].map(({ label, value, setter, icon, type, secure }) => (
            <View key={label} style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{label}</Text>
              <View style={styles.inputRow}>
                <Ionicons name={icon as React.ComponentProps<typeof Ionicons>["name"]} size={18} color="#555555" />
                <TextInput
                  value={value}
                  onChangeText={setter}
                  keyboardType={type as import("react-native").KeyboardTypeOptions}
                  secureTextEntry={secure}
                  placeholder={label}
                  placeholderTextColor="#444444"
                  style={styles.input}
                  textAlign="right"
                />
                {label === "كلمة المرور" && (
                  <TouchableOpacity onPress={() => setObscure(!obscure)}>
                    <Ionicons name={obscure ? "eye-off-outline" : "eye-outline"} size={18} color="#555555" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}

          {!!error && <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>}

          <LiquidButton
            title="إنشاء حساب"
            variant="primary"
            size="lg"
            loading={loading}
            onPress={handleSignUp}
          />

          <View style={styles.signInRow}>
            <Text style={styles.signInLabel}>لديك حساب بالفعل؟</Text>
            <LiquidButton
              title="تسجيل الدخول"
              variant="ghost"
              size="sm"
              onPress={() => router.push("/sign-in")}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  topBar: { paddingHorizontal: 16, paddingBottom: 8 },
  backBtn: { padding: 8, alignSelf: "flex-end" },
  content: { paddingHorizontal: 28, gap: 0 },
  title: { fontSize: 28, fontWeight: "800", textAlign: "right", marginBottom: 6, color: "#FFFFFF", letterSpacing: 0.2 },
  subtitle: { fontSize: 14, textAlign: "right", marginBottom: 32, color: "#A0A0A0" },
  form: { gap: 18 },
  inputGroup: { gap: 8 },
  inputLabel: { fontSize: 13, fontWeight: "600", textAlign: "right", color: "#A0A0A0" },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#242424",
    backgroundColor: "#141414",
    paddingHorizontal: 16,
    height: 54,
    gap: 12,
  },
  input: { flex: 1, fontSize: 14, height: 54, color: "#FFFFFF" },
  errorText: { fontSize: 13, textAlign: "right" },
  btn: {
    height: 56,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  btnText: { color: "#000000", fontSize: 16, fontWeight: "700" },
  signInRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 },
  signInLabel: { fontSize: 14, color: "#A0A0A0" },
  signInLink: { fontSize: 14, fontWeight: "700", color: "#FFFFFF" },
});
