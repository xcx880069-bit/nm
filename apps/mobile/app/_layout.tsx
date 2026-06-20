import {
  Cairo_400Regular,
  Cairo_600SemiBold,
  Cairo_700Bold,
  Cairo_900Black,
} from "@expo-google-fonts/cairo";
import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_900Black,
} from "@expo-google-fonts/inter";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { Stack, useRouter, useRootNavigationState } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState, useCallback } from "react";
import { Platform, View, ActivityIndicator } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { queryClient } from "@/lib/queryClient";

// Routes that require authentication
const PROTECTED_ROUTES = [
  '/coins',
  '/shop',
  '/settings',
  '/edit-profile',
  '/notifications',
  '/rewards',
];

// Routes only for guests (not authenticated)
const GUEST_ONLY_ROUTES = [
  '/auth',
  '/sign-in',
  '/sign-up',
];

/**
 * Navigation Guard Component
 * Protects routes that require authentication
 */
function NavigationGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const navigationState = useRootNavigationState();
  const { isAuthenticated, isLoading } = useAuth();
  const hasCheckedAuth = useCallback(() => {
    return !isLoading;
  }, [isLoading]);

  useEffect(() => {
    if (isLoading) return;
    if (!navigationState?.routes?.length) return;

    // Get current route from navigation state
    const currentRoute = navigationState.routes[navigationState.routes.length - 1];
    if (!currentRoute) return;

    const routeName = '/' + (currentRoute.params?.id ? `series/${currentRoute.params.id}` : currentRoute.name);

    // Check if route requires auth
    const requiresAuth = PROTECTED_ROUTES.some(route => routeName.startsWith(route));
    const isGuestOnly = GUEST_ONLY_ROUTES.includes(routeName);

    if (requiresAuth && !isAuthenticated) {
      // Redirect to login
      router.replace('/auth');
    } else if (isGuestOnly && isAuthenticated) {
      // Redirect to home for authenticated users
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isLoading, navigationState]);

  return <>{children}</>;
}

if (Platform.OS !== "web") {
  try {
    SplashScreen.preventAutoHideAsync();
  } catch {}
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_600SemiBold,
    Cairo_700Bold,
    Cairo_900Black,
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_900Black,
  });

  const [forceReady, setForceReady] = useState(Platform.OS === "web" ? false : false);
  useEffect(() => {
    if (Platform.OS === "web") {
      const t = setTimeout(() => setForceReady(true), 4000);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      if (Platform.OS !== "web") {
        try {
          SplashScreen.hideAsync();
        } catch {}
      }
    }
  }, [fontsLoaded, fontError]);

  const ready = fontsLoaded || !!fontError || forceReady;

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#000000",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ActivityIndicator size="large" color="#FFFFFF" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <NavigationGuard>
                <StatusBar style="light" />
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="auth" options={{ animation: 'fade' }} />
                  <Stack.Screen name="sign-in" />
                  <Stack.Screen name="sign-up" />
                  <Stack.Screen name="onboarding" />
                  <Stack.Screen name="splash" />
                  <Stack.Screen name="series/[id]" />
                  <Stack.Screen name="video-player" />
                  <Stack.Screen name="coins" />
                  <Stack.Screen name="shop" />
                  <Stack.Screen name="settings" />
                  <Stack.Screen name="edit-profile" />
                  <Stack.Screen name="forgot-password" />
                  <Stack.Screen name="verify-otp" />
                  <Stack.Screen name="notifications" />
                  <Stack.Screen name="search" />
                  <Stack.Screen name="rewards" />
                  <Stack.Screen name="terms" />
                  <Stack.Screen name="privacy" />
                </Stack>
              </NavigationGuard>
            </AuthProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
