import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Image } from "expo-image";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  type KeyboardTypeOptions,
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
import { BiometricService } from "@/features/auth/BiometricService";
import type { ColorPalette } from "@theme/colors";

export default function SignInScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [obscure, setObscure] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  // Check biometric availability on mount
  React.useEffect(() => {
    const checkBiometric = async () => {
      const available = await BiometricService.isAvailable();
      setBiometricAvailable(available);
    };
    checkBiometric();
  }, []);

  // Handle biometric authentication
  const handleBiometricAuth = async () => {
    try {
      const success = await BiometricService.authenticate("تسجيل الدخول بـ البصمة");
      if (success) {
        // For biometric, we need stored credentials or use device auth
        Alert.alert("✅", "تم التحقق من البصمة بنجاح!");
      }
    } catch (error) {
      console.log("Biometric auth failed:", error);
    }
  };

  const handleSignIn = async () => {
    if (!email.includes("@")) { setError("بريد إلكتروني غير صالح"); return; }
    if (password.length < 12) { setError("كلمة المرور يجب أن تكون 12 حرفاً على الأقل"); return; }
    setLoading(true);
    setError("");
    const result = await signIn(email.trim(), password);
    setLoading(false);
    if (result.success) {
      router.replace("/(tabs)");
    } else {
      setError(result.error ?? "فشل تسجيل الدخول");
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.logoRow}>
          <Image
            source={require("../assets/images/hoxbox-logo.jpg")}
            style={styles.logoImg}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.title}>مرحباً بعودتك</Text>
        <Text style={styles.subtitle}>سجّل دخولك للمتابعة</Text>

        <View style={styles.form}>
          <InputField
            label="البريد الإلكتروني"
            value={email}
            onChangeText={setEmail}
            icon="mail-outline"
            keyboardType="email-address"
            colors={colors}
            placeholder="example@email.com"
          />
          <View>
            <InputField
              label="كلمة المرور"
              value={password}
              onChangeText={setPassword}
              icon="lock-closed-outline"
              secureTextEntry={obscure}
              colors={colors}
              placeholder="••••••••"
              rightIcon={
                <TouchableOpacity onPress={() => setObscure(!obscure)}>
                  <Ionicons
                    name={obscure ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color="#555555"
                  />
                </TouchableOpacity>
              }
            />
            <TouchableOpacity
              onPress={() => router.push("/forgot-password")}
              style={styles.forgotBtn}
            >
              <Text style={styles.forgotText}>نسيت كلمة المرور؟</Text>
            </TouchableOpacity>
          </View>

          {!!error && (
            <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
          )}

          <LiquidButton
            title="دخول"
            variant="primary"
            size="lg"
            loading={loading}
            onPress={handleSignIn}
          />

          <View style={styles.signUpRow}>
            <Text style={styles.signUpLabel}>ليس لديك حساب؟</Text>
            <LiquidButton
              title="إنشاء حساب"
              variant="ghost"
              size="sm"
              onPress={() => router.push("/sign-up")}
            />
          </View>

          {/* Biometric Login Button */}
          {biometricAvailable && (
            <View style={styles.biometricRow}>
              <TouchableOpacity
                style={[styles.biometricBtn, { borderColor: colors.border }]}
                onPress={handleBiometricAuth}
              >
                <Ionicons name="finger-print" size={32} color={colors.primary} />
                <Text style={[styles.biometricText, { color: colors.textSecondary }]}>
                  تسجيل الدخول بالبصمة
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Guest login removed for compliance - streaming apps require authentication */}
          {/* See: Google Play Policy - User Authentication Required for Premium Content */}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

interface InputFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  keyboardType?: KeyboardTypeOptions;
  secureTextEntry?: boolean;
  colors: ColorPalette;
  placeholder?: string;
  rightIcon?: React.ReactNode;
}

function InputField({
  label, value, onChangeText, icon, keyboardType, secureTextEntry, colors, placeholder, rightIcon
}: InputFieldProps) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={styles.inputRow}>
        <Ionicons name={icon} size={18} color="#555555" style={styles.inputIcon} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          placeholder={placeholder}
          placeholderTextColor="#444444"
          style={styles.input}
          textAlign="right"
        />
        {rightIcon}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  content: { paddingHorizontal: 28, gap: 0 },
  logoRow: { alignItems: "center", marginBottom: 32 },
  logoImg: { width: 200, height: 90 },
  title: { fontSize: 28, fontWeight: "800", textAlign: "right", marginBottom: 6, color: "#FFFFFF", letterSpacing: 0.2 },
  subtitle: { fontSize: 14, textAlign: "right", marginBottom: 36, color: "#A0A0A0" },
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
  inputIcon: {},
  input: { flex: 1, fontSize: 14, height: 54, color: "#FFFFFF" },
  forgotBtn: { alignSelf: "flex-start", paddingTop: 10, paddingBottom: 4 },
  forgotText: { fontSize: 13, fontWeight: "600", color: "#FFFFFF" },
  errorText: { fontSize: 13, textAlign: "right" },
  btn: {
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
    backgroundColor: "#FFFFFF",
  },
  btnText: { color: "#000000", fontSize: 16, fontWeight: "700" },
  signUpRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 },
  signUpLabel: { fontSize: 14, color: "#A0A0A0" },
  signUpLink: { fontSize: 14, fontWeight: "700", color: "#FFFFFF" },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: "#242424" },
  dividerText: { fontSize: 12, color: "#555555" },
  guestBtn: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#242424",
    backgroundColor: "#0D0D0D",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  guestText: { fontSize: 15, fontWeight: "600", color: "#FFFFFF" },
  biometricRow: {
    marginTop: 24,
    alignItems: "center",
  },
  biometricBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: "#141414",
  },
  biometricText: { fontSize: 14, fontWeight: "600" },
});
