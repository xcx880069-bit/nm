import { Platform } from "react-native";

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  "2xl": 32,
  "3xl": 40,
  "4xl": 48,
  "5xl": 64,
} as const;

export const radius = {
  xs: 4,
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  "2xl": 24,
  "3xl": 32,
  full: 9999,
} as const;

export const typography = {
  size: {
    xs: 10,
    sm: 12,
    base: 14,
    md: 16,
    lg: 18,
    xl: 20,
    "2xl": 24,
    "3xl": 28,
    "4xl": 32,
    hero: 40,
  },
  weight: {
    regular: "400" as const,
    medium: "500" as const,
    semiBold: "600" as const,
    bold: "700" as const,
    extraBold: "800" as const,
    black: "900" as const,
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
  family: {
    regular: "Cairo_400Regular",
    semiBold: "Cairo_600SemiBold",
    bold: "Cairo_700Bold",
    black: "Cairo_900Black",
  },
} as const;

export const shadows = {
  none: {},
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32,
    shadowRadius: 20,
    elevation: 10,
  },
  xl: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 28,
    elevation: 14,
  },
  glow: (color: string, intensity: number = 0.55) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: intensity,
    shadowRadius: 24,
    elevation: 12,
  }),
} as const;

export const animation = {
  spring: {
    fast: { tension: 80, friction: 8 },
    medium: { tension: 50, friction: 7 },
    bouncy: { tension: 40, friction: 5 },
    stiff: { tension: 120, friction: 12 },
  },
  timing: {
    instant: 100,
    fast: 150,
    normal: 250,
    slow: 400,
    xslow: 600,
  },
  easing: {
    in: "ease-in" as const,
    out: "ease-out" as const,
    inOut: "ease-in-out" as const,
  },
} as const;

export const hitSlop = {
  xs: { top: 4, bottom: 4, left: 4, right: 4 },
  sm: { top: 8, bottom: 8, left: 8, right: 8 },
  md: { top: 12, bottom: 12, left: 12, right: 12 },
  lg: { top: 16, bottom: 16, left: 16, right: 16 },
  xl: { top: 20, bottom: 20, left: 20, right: 20 },
} as const;

export const breakpoints = {
  phone: 0,
  tablet: 768,
  desktop: 1024,
} as const;

export const layout = {
  maxWidth: 600,
  headerHeight: Platform.OS === "ios" ? 88 : 64,
  tabBarHeight: Platform.OS === "ios" ? 84 : 60,
  cardAspectRatio: 3 / 4,
  thumbnailAspectRatio: 16 / 9,
} as const;

export const accessibility = {
  minimumTouchTarget: 44,
  minimumContrastRatio: 4.5,
} as const;
