import { router } from "expo-router";
import React, { useEffect, useRef, useCallback } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { AnimatedLogo } from "@/components/AnimatedLogo";

export default function SplashScreen() {
  const colors = useColors();
  const { isOnboarded, hasAcceptedTerms, isAuthenticated, isLoading } = useAuth();
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const textFade  = useRef(new Animated.Value(0)).current;
  const glowAnim  = useRef(new Animated.Value(0)).current;

  const navigate = useCallback(() => {
    if (isAuthenticated && hasAcceptedTerms) {
      router.replace("/(tabs)");
    } else if (!isOnboarded) {
      router.replace("/onboarding");
    } else if (!hasAcceptedTerms) {
      router.replace("/terms");
    } else {
      router.replace("/auth");
    }
  }, [isAuthenticated, hasAcceptedTerms, isOnboarded]);

  useEffect(() => {
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(textFade, {
        toValue: 1,
        duration: 500,
        delay: 600,
        useNativeDriver: true,
      }),
      Animated.timing(glowAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      if (!isLoading) navigate();
    }, 2000);

    return () => clearTimeout(timer);
  }, [isLoading, navigate]);

  useEffect(() => {
    if (!isLoading) {
      const timer = setTimeout(navigate, 2200);
      return () => clearTimeout(timer);
    }
  }, [isLoading, navigate]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.logoContainer, { opacity: fadeAnim }]}>
        <AnimatedLogo size="large" autoPlay />
      </Animated.View>

      <Animated.Text style={[styles.tagline, { opacity: textFade }]}>
        دراما في لمح البصر
      </Animated.Text>

      <Animated.View style={[styles.dotsRow, { opacity: glowAnim }]}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.dot, i === 1 && styles.dotActive]} />
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    gap: 32,
  },
  logoContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  tagline: {
    fontSize: 15,
    fontWeight: "400",
    color: "#555555",
    letterSpacing: 2,
    textAlign: "center",
  },
  dotsRow: {
    flexDirection: "row",
    gap: 8,
    position: "absolute",
    bottom: 60,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#333333",
  },
  dotActive: {
    backgroundColor: "#FFFFFF",
    width: 18,
  },
});
