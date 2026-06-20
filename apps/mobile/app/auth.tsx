/**
 * ╔═══════════════════════════════════════════════════════════════════════════════════╗
 * ║                    💧 HOXBOX UNIFIED AUTH SCREEN                              ║
 * ║                                                                            ║
 * ║  🔮 Liquid Glass Design System                                             ║
 * ║  📱 Split Diagonal Layout                                                  ║
 * ║  ⚡ Smooth Animated Transitions                                            ║
 * ║  🌙 Dark/Light Mode Support                                               ║
 * ╚═══════════════════════════════════════════════════════════════════════════════════╝
 */

import React, { useState, useCallback, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedGestureHandler,
  withSpring,
  withTiming,
  interpolate,
  Extrapolation,
  runOnJS,
  Easing,
} from "react-native-reanimated";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { LiquidButton } from "@/components/ui";
import { BiometricService } from "@/features/auth/BiometricService";

// ═══════════════════════════════════════════════════════════════════════════════════
//                              📐 DEVICE DIMENSIONS
// ═══════════════════════════════════════════════════════════════════════════════════
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const SPLIT_POSITION = SCREEN_WIDTH * 0.38; // 38% left side for form

// ═══════════════════════════════════════════════════════════════════════════════════
//                              🎨 GLASS CARD COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════════

interface GlassCardProps {
  children: React.ReactNode;
  style?: any;
  intensity?: number;
}

const GlassCard: React.FC<GlassCardProps> = ({ children, style, intensity = 25 }) => {
  const colors = useColors();
  const isDark = colors.background === "#000000" || colors.background === "#0A0A0A";

  return (
    <View style={[styles.glassCard, style]}>
      <BlurView
        intensity={intensity}
        tint={isDark ? "dark" : "light"}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          styles.glassBorder,
          {
            borderColor: isDark
              ? "rgba(255,255,255,0.15)"
              : "rgba(255,255,255,0.6)",
          },
        ]}
      />
      <LinearGradient
        colors={
          isDark
            ? ["rgba(30,30,40,0.85)", "rgba(20,20,30,0.9)"]
            : ["rgba(255,255,255,0.85)", "rgba(245,245,250,0.9)"]
        }
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      />
      <View style={styles.glassContent}>{children}</View>
      
      {/* Soft Glow Effect */}
      <View
        style={[
          styles.glassGlow,
          {
            shadowColor: "#6366F1",
            shadowOpacity: 0.15,
          },
        ]}
      />
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════════
//                              💧 LIQUID INPUT COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════════

interface LiquidInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  icon: string;
  placeholder?: string;
  secureTextEntry?: boolean;
  isPassword?: boolean;
  keyboardType?: "default" | "email-address" | "numeric" | "phone-pad";
  rightElement?: React.ReactNode;
  error?: string;
}

const LiquidInput: React.FC<LiquidInputProps> = ({
  label,
  value,
  onChangeText,
  icon,
  placeholder,
  secureTextEntry,
  isPassword,
  keyboardType = "default",
  rightElement,
  error,
}) => {
  const colors = useColors();
  const isDark = colors.background === "#000000" || colors.background === "#0A0A0A";
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(!secureTextEntry);

  const borderColor = error
    ? "#EF4444"
    : isFocused
    ? "#6366F1"
    : isDark
    ? "rgba(255,255,255,0.1)"
    : "rgba(0,0,0,0.1)";

  const glowOpacity = isFocused ? 0.3 : 0;

  return (
    <View style={styles.inputContainer}>
      <Text
        style={[
          styles.inputLabel,
          { color: error ? "#EF4444" : isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.6)" },
        ]}
      >
        {label}
      </Text>
      
      <View
        style={[
          styles.inputWrapper,
          {
            backgroundColor: isDark
              ? "rgba(255,255,255,0.05)"
              : "rgba(0,0,0,0.03)",
            borderColor,
          },
        ]}
      >
        {/* Glow on focus */}
        <View
          style={[
            styles.inputGlow,
            {
              shadowColor: error ? "#EF4444" : "#6366F1",
              shadowOpacity: glowOpacity,
            },
          ]}
        />
        
        <Ionicons
          name={icon as any}
          size={18}
          color={error ? "#EF4444" : isFocused ? "#6366F1" : isDark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)"}
          style={styles.inputIcon}
        />
        
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={isDark ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.3)"}
          secureTextEntry={isPassword && !showPassword}
          keyboardType={keyboardType}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={[
            styles.input,
            { color: isDark ? "#FFFFFF" : "#000000" },
          ]}
          autoCapitalize="none"
          autoCorrect={false}
        />
        
        {isPassword && (
          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
            style={styles.inputRight}
          >
            <Ionicons
              name={showPassword ? "eye-off-outline" : "eye-outline"}
              size={18}
              color={isDark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)"}
            />
          </TouchableOpacity>
        )}
        
        {rightElement && <View style={styles.inputRight}>{rightElement}</View>}
      </View>
      
      {error && <Text style={styles.inputError}>{error}</Text>}
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════════
//                              🎯 MAIN AUTH SCREEN
// ═══════════════════════════════════════════════════════════════════════════════════

export default function AuthScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signIn, signUp } = useAuth();
  const isDark = colors.background === "#000000" || colors.background === "#0A0A0A";

  // Auth state
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Form state - Login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Form state - Register
  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerConfirm, setRegisterConfirm] = useState("");

  // Biometric
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  // Animation values
  const formSlideX = useSharedValue(0);
  const welcomeOpacity = useSharedValue(1);
  const contentFade = useSharedValue(1);
  const diagonalAngle = useSharedValue(0);

  // Check biometric on mount
  useEffect(() => {
    const checkBiometric = async () => {
      const available = await BiometricService.isAvailable();
      setBiometricAvailable(available);
    };
    checkBiometric();
  }, []);

  // Toggle between login and register
  const toggleAuthMode = useCallback(
    (toLogin: boolean) => {
      // Animate transition
      contentFade.value = withTiming(0, { duration: 150 }, () => {
        runOnJS(setIsLogin)(toLogin);
        contentFade.value = withTiming(1, { duration: 200 });
      });
    },
    [contentFade]
  );

  // Handle Login
  const handleLogin = async () => {
    if (!loginEmail.includes("@")) {
      setError("بريد إلكتروني غير صالح");
      return;
    }
    if (loginPassword.length < 12) {
      setError("كلمة المرور يجب أن تكون 12 حرفاً على الأقل");
      return;
    }

    setLoading(true);
    setError("");
    const result = await signIn(loginEmail.trim(), loginPassword);
    setLoading(false);

    if (result.success) {
      router.replace("/(tabs)");
    } else {
      setError(result.error ?? "فشل تسجيل الدخول");
    }
  };

  // Handle Register
  const handleRegister = async () => {
    if (!registerName.trim()) {
      setError("الاسم مطلوب");
      return;
    }
    if (!registerEmail.includes("@")) {
      setError("بريد إلكتروني غير صالح");
      return;
    }
    if (registerPassword.length < 12) {
      setError("كلمة المرور يجب أن تكون 12 حرفاً على الأقل");
      return;
    }
    if (registerPassword !== registerConfirm) {
      setError("كلمتا المرور غير متطابقتين");
      return;
    }

    setLoading(true);
    setError("");
    const result = await signUp(registerName, registerEmail.trim(), registerPassword);
    setLoading(false);

    if (result.success) {
      router.replace("/verify-otp");
    } else {
      setError(result.error ?? "فشل إنشاء الحساب");
    }
  };

  // Handle biometric
  const handleBiometric = async () => {
    try {
      const success = await BiometricService.authenticate("تسجيل الدخول بالبصمة");
      if (success) {
        // Would need to implement stored credentials
      }
    } catch (err) {
      console.log("Biometric failed:", err);
    }
  };

  // Animated styles
  const formAnimatedStyle = useAnimatedStyle(() => ({
    opacity: contentFade.value,
    transform: [
      {
        translateX: interpolate(
          contentFade.value,
          [0, 1],
          [20, 0]
        ),
      },
    ],
  }));

  // Welcome panel animated style
  const welcomeAnimatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(contentFade.value, [0, 1], [0.7, 1]),
  }));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />

      {/* ========== LEFT SIDE - GLASS FORM ========== */}
      <View style={styles.leftSide}>
        {/* Liquid Glass Card */}
        <GlassCard style={styles.glassFormCard}>
          <Animated.View style={[styles.formContent, formAnimatedStyle]}>
            {/* Logo */}
            <View style={styles.logoContainer}>
              <LinearGradient
                colors={["#6366F1", "#8B5CF6", "#A855F7"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.logoGradient}
              >
                <Text style={styles.logoText}>H</Text>
              </LinearGradient>
              <Text style={[styles.appName, { color: isDark ? "#FFFFFF" : "#000000" }]}>
                HOXBOX
              </Text>
            </View>

            {/* Title */}
            <Text style={[styles.title, { color: isDark ? "#FFFFFF" : "#000000" }]}>
              {isLogin ? "مرحباً بعودتك" : "إنشاء حساب جديد"}
            </Text>
            <Text style={[styles.subtitle, { color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.5)" }]}>
              {isLogin
                ? "سجّل دخولك للمتابعة"
                : "انضم إلينا لمشاهدة أفضل المسلسلات"}
            </Text>

            {/* Error Message */}
            {error ? (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={18} color="#EF4444" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* Login Form */}
            {isLogin ? (
              <>
                <LiquidInput
                  label="البريد الإلكتروني"
                  value={loginEmail}
                  onChangeText={(text) => {
                    setLoginEmail(text);
                    setError("");
                  }}
                  icon="mail-outline"
                  placeholder="example@email.com"
                  keyboardType="email-address"
                />

                <LiquidInput
                  label="كلمة المرور"
                  value={loginPassword}
                  onChangeText={(text) => {
                    setLoginPassword(text);
                    setError("");
                  }}
                  icon="lock-closed-outline"
                  placeholder="••••••••"
                  isPassword
                  secureTextEntry
                />

                {/* Forgot Password */}
                <TouchableOpacity
                  style={styles.forgotPassword}
                  onPress={() => router.push("/forgot-password")}
                >
                  <Text style={[styles.forgotText, { color: "#6366F1" }]}>
                    نسيت كلمة المرور؟
                  </Text>
                </TouchableOpacity>

                {/* Submit Button */}
                <LiquidButton
                  title="دخول"
                  variant="primary"
                  size="lg"
                  loading={loading}
                  onPress={handleLogin}
                  style={styles.submitButton}
                />

                {/* Biometric */}
                {biometricAvailable && (
                  <TouchableOpacity
                    style={styles.biometricButton}
                    onPress={handleBiometric}
                  >
                    <Ionicons name="finger-print" size={24} color="#6366F1" />
                    <Text style={[styles.biometricText, { color: "#6366F1" }]}>
                      تسجيل بالبصمة
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            ) : (
              <>
                <LiquidInput
                  label="الاسم"
                  value={registerName}
                  onChangeText={(text) => {
                    setRegisterName(text);
                    setError("");
                  }}
                  icon="person-outline"
                  placeholder="اسمك الكامل"
                />

                <LiquidInput
                  label="البريد الإلكتروني"
                  value={registerEmail}
                  onChangeText={(text) => {
                    setRegisterEmail(text);
                    setError("");
                  }}
                  icon="mail-outline"
                  placeholder="example@email.com"
                  keyboardType="email-address"
                />

                <LiquidInput
                  label="كلمة المرور"
                  value={registerPassword}
                  onChangeText={(text) => {
                    setRegisterPassword(text);
                    setError("");
                  }}
                  icon="lock-closed-outline"
                  placeholder="12 حرفاً على الأقل"
                  isPassword
                  secureTextEntry
                />

                <LiquidInput
                  label="تأكيد كلمة المرور"
                  value={registerConfirm}
                  onChangeText={(text) => {
                    setRegisterConfirm(text);
                    setError("");
                  }}
                  icon="shield-checkmark-outline"
                  placeholder="أعد إدخال كلمة المرور"
                  isPassword
                  secureTextEntry
                />

                {/* Submit Button */}
                <LiquidButton
                  title="إنشاء حساب"
                  variant="primary"
                  size="lg"
                  loading={loading}
                  onPress={handleRegister}
                  style={styles.submitButton}
                />
              </>
            )}

            {/* Toggle Auth Mode */}
            <View style={styles.toggleContainer}>
              <Text style={[styles.toggleText, { color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.5)" }]}>
                {isLogin ? "ليس لديك حساب؟" : "لديك حساب بالفعل؟"}
              </Text>
              <TouchableOpacity onPress={() => toggleAuthMode(!isLogin)}>
                <Text style={[styles.toggleButton, { color: "#6366F1" }]}>
                  {isLogin ? "إنشاء حساب" : "تسجيل الدخول"}
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </GlassCard>
      </View>

      {/* ========== RIGHT SIDE - WELCOME PANEL ========== */}
      <View style={styles.rightSide}>
        {/* Diagonal Gradient */}
        <LinearGradient
          colors={
            isDark
              ? ["#1E1B4B", "#312E81", "#1E1B4B"]
              : ["#E0E7FF", "#C7D2FE", "#A5B4FC"]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Decorative Orbs */}
        <View style={[styles.orb, styles.orb1, { backgroundColor: "rgba(99,102,241,0.3)" }]} />
        <View style={[styles.orb, styles.orb2, { backgroundColor: "rgba(168,85,247,0.2)" }]} />
        <View style={[styles.orb, styles.orb3, { backgroundColor: "rgba(139,92,246,0.25)" }]} />

        {/* Welcome Content */}
        <Animated.View style={[styles.welcomeContent, welcomeAnimatedStyle]}>
          {/* Animated Logo */}
          <View style={styles.welcomeLogo}>
            <LinearGradient
              colors={["#FFFFFF", "rgba(255,255,255,0.7)"]}
              style={styles.welcomeLogoGradient}
            >
              <Text style={styles.welcomeLogoText}>H</Text>
            </LinearGradient>
          </View>

          <Text style={styles.welcomeTitle}>
            {isLogin ? "أهلاً بك مجدداً!" : "مرحباً بك!"}
          </Text>

          <Text style={styles.welcomeSubtitle}>
            {isLogin
              ? "استمتع بأحدث المسلسلات والأفلام العربية والتركية"
              : "ابدأ رحلتك مع أفضل محتوى الترفيه"}
          </Text>

          {/* Features */}
          <View style={styles.features}>
            {[
              { icon: "film-outline", text: "آلاف المسلسلات والأفلام" },
              { icon: "sparkles", text: "جودة HD و 4K" },
              { icon: "globe-outline", text: "ترجمة احترافية" },
            ].map((feature, index) => (
              <View key={index} style={styles.featureItem}>
                <View style={styles.featureIcon}>
                  <Ionicons name={feature.icon as any} size={20} color="#FFFFFF" />
                </View>
                <Text style={styles.featureText}>{feature.text}</Text>
              </View>
            ))}
          </View>

          {/* Skip for now - Guest Mode */}
          <TouchableOpacity
            style={styles.skipButton}
            onPress={() => router.push("/(tabs)")}
          >
            <Text style={styles.skipText}>تخطي للآن</Text>
            <Ionicons name="arrow-forward" size={16} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
        </Animated.View>

        {/* Bottom decoration */}
        <View style={styles.bottomDecoration}>
          <View style={styles.bottomLine} />
        </View>
      </View>

      {/* Diagonal Separator */}
      <View style={styles.diagonalSeparator}>
        <LinearGradient
          colors={[
            isDark ? "#1E1B4B" : "#E0E7FF",
            isDark ? "#312E81" : "#C7D2FE",
            isDark ? "#1E1B4B" : "#E0E7FF",
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.diagonalGradient}
        />
      </View>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════════
//                              📦 STYLES
// ═══════════════════════════════════════════════════════════════════════════════════

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "row",
  },

  // ===== LEFT SIDE - FORM =====
  leftSide: {
    flex: 1,
    paddingTop: 50,
    paddingHorizontal: 20,
    zIndex: 10,
  },

  glassFormCard: {
    flex: 1,
    borderRadius: 32,
    overflow: "hidden",
  },

  glassBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 32,
    borderWidth: 1,
  },

  glassGlow: {
    position: "absolute",
    top: -20,
    left: -20,
    right: -20,
    bottom: -20,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 40,
  },

  glassContent: {
    flex: 1,
  },

  formContent: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
  },

  logoContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 32,
    gap: 12,
  },

  logoGradient: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  logoText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFFFFF",
  },

  appName: {
    fontSize: 24,
    fontWeight: "bold",
    letterSpacing: 1,
  },

  title: {
    fontSize: 26,
    fontWeight: "800",
    textAlign: "right",
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 14,
    textAlign: "right",
    marginBottom: 24,
  },

  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(239,68,68,0.1)",
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },

  errorText: {
    color: "#EF4444",
    fontSize: 13,
    flex: 1,
  },

  inputContainer: {
    marginBottom: 16,
  },

  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
    textAlign: "right",
  },

  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    height: 52,
    overflow: "hidden",
  },

  inputGlow: {
    position: "absolute",
    top: -10,
    left: -10,
    right: -10,
    bottom: -10,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 20,
  },

  inputIcon: {
    marginLeft: 10,
  },

  input: {
    flex: 1,
    fontSize: 15,
    textAlign: "right",
    height: "100%",
  },

  inputRight: {
    padding: 4,
  },

  inputError: {
    color: "#EF4444",
    fontSize: 12,
    marginTop: 4,
    textAlign: "right",
  },

  forgotPassword: {
    alignSelf: "flex-start",
    marginBottom: 20,
  },

  forgotText: {
    fontSize: 13,
    fontWeight: "600",
  },

  submitButton: {
    marginBottom: 16,
  },

  biometricButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 14,
  },

  biometricText: {
    fontSize: 14,
    fontWeight: "600",
  },

  toggleContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },

  toggleText: {
    fontSize: 14,
  },

  toggleButton: {
    fontSize: 14,
    fontWeight: "700",
  },

  // ===== RIGHT SIDE - WELCOME =====
  rightSide: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    width: "45%",
    overflow: "hidden",
  },

  welcomeContent: {
    flex: 1,
    padding: 30,
    justifyContent: "center",
    alignItems: "center",
  },

  welcomeLogo: {
    marginBottom: 24,
  },

  welcomeLogoGradient: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#FFFFFF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
  },

  welcomeLogoText: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#1E1B4B",
  },

  welcomeTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#FFFFFF",
    textAlign: "center",
    marginBottom: 12,
  },

  welcomeSubtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 32,
  },

  features: {
    gap: 16,
    width: "100%",
  },

  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },

  featureText: {
    fontSize: 14,
    color: "#FFFFFF",
    fontWeight: "500",
  },

  skipButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 40,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },

  skipText: {
    fontSize: 14,
    color: "rgba(255,255,255,0.7)",
    fontWeight: "500",
  },

  bottomDecoration: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    overflow: "hidden",
  },

  bottomLine: {
    height: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    marginHorizontal: 40,
  },

  // Decorative Orbs
  orb: {
    position: "absolute",
    borderRadius: 9999,
  },

  orb1: {
    width: 200,
    height: 200,
    top: -50,
    right: -50,
  },

  orb2: {
    width: 150,
    height: 150,
    bottom: 100,
    left: -30,
  },

  orb3: {
    width: 100,
    height: 100,
    bottom: -30,
    right: 20,
  },

  // Diagonal Separator
  diagonalSeparator: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: "35%",
    width: 40,
    transform: [{ skewX: "-15deg" }],
    overflow: "hidden",
    zIndex: 5,
  },

  diagonalGradient: {
    flex: 1,
  },
});
