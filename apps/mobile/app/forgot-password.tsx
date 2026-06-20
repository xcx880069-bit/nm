import { LiquidButton } from "@/components/ui";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { apiClient } from "@/api/client";

export default function ForgotPasswordScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSend = async () => {
    if (!email.includes("@")) return;
    setLoading(true);
    try {
      await apiClient.post('/auth/forgot-password', { email });
      setSent(true);
    } catch (error) {
      setError('فشل في إرسال رمز إعادة التعيين');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-forward" size={24} color="#FFFFFF" />
      </TouchableOpacity>

      <View style={styles.content}>
        {sent ? (
          <>
            <View style={styles.iconBox}>
              <Ionicons name="checkmark-circle" size={60} color={colors.success} />
            </View>
            <Text style={styles.title}>تم الإرسال!</Text>
            <Text style={styles.subtitle}>
              راجع بريدك الإلكتروني لإعادة تعيين كلمة المرور.
            </Text>
            <TouchableOpacity
              onPress={() => router.replace("/sign-in")}
              style={styles.btn}
            >
              <Text style={styles.btnText}>العودة لتسجيل الدخول</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <View style={styles.iconBox}>
              <Ionicons name="key" size={52} color="#FFFFFF" />
            </View>
            <Text style={styles.title}>نسيت كلمة المرور؟</Text>
            <Text style={styles.subtitle}>
              أدخل بريدك الإلكتروني وسنرسل لك رابط إعادة التعيين.
            </Text>
            <View style={styles.inputRow}>
              <Ionicons name="mail-outline" size={18} color="#555555" />
              <TextInput
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                placeholder="البريد الإلكتروني"
                placeholderTextColor="#444444"
                style={styles.input}
                textAlign="right"
              />
            </View>
            {!!error && <Text style={{ color: "#EF4444", fontSize: 13, textAlign: "right" }}>{error}</Text>}
            <TouchableOpacity
              onPress={handleSend}
              disabled={loading || !email.includes("@")}
              style={[styles.btn, { opacity: email.includes("@") ? 1 : 0.4 }]}
            >
              {loading
                ? <ActivityIndicator color="#000000" />
                : <Text style={styles.btnText}>إرسال</Text>
              }
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  backBtn: { padding: 16, alignSelf: "flex-end" },
  content: { flex: 1, paddingHorizontal: 28, alignItems: "center", paddingTop: 20, gap: 24 },
  iconBox: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#141414",
    borderWidth: 1,
    borderColor: "#242424",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  title: { fontSize: 26, fontWeight: "800", textAlign: "center", color: "#FFFFFF" },
  subtitle: { fontSize: 14, textAlign: "center", lineHeight: 23, color: "#A0A0A0" },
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
    width: "100%",
  },
  input: { flex: 1, fontSize: 14, height: 54, color: "#FFFFFF" },
  btn: {
    width: "100%",
    height: 56,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: { color: "#000000", fontSize: 16, fontWeight: "700" },
});
