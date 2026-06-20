/**
 * ╔═══════════════════════════════════════════════════════════════════════════════════╗
 * ║                         💧 LIQUID GLASS BUTTON SYSTEM                          ║
 * ║                                                                                 ║
 * ║  🎨 Glass Morphism + Liquid Morphing Effect                                     ║
 * ║  🔮 3D Depth + Soft Glow + Light Reflections                                    ║
 * ║  ⚡ Smooth Spring Animations + 3D Transforms                                    ║
 * ║  🎮 Premium Icon Button Mode with 3D Hover/Press Effects                         ║
 * ╚═══════════════════════════════════════════════════════════════════════════════════╝
 */

import React, { memo, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  StyleProp,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
  Extrapolation,
} from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";

// ═══════════════════════════════════════════════════════════════════════════════════
//                              📊 TYPES & INTERFACES
// ═══════════════════════════════════════════════════════════════════════════════════

export type LiquidButtonVariant = "primary" | "secondary" | "success" | "warning" | "danger" | "ghost";
export type LiquidButtonSize = "sm" | "md" | "lg" | "xl";
export type LiquidButtonMode = "default" | "icon"; // icon = menu/hamburger buttons

export interface LiquidButtonProps {
  // Content
  title?: string;
  children?: React.ReactNode;
  
  // Styling
  variant?: LiquidButtonVariant;
  size?: LiquidButtonSize;
  mode?: LiquidButtonMode;
  fullWidth?: boolean;
  
  // States
  loading?: boolean;
  disabled?: boolean;
  
  // Icons
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  
  // Callbacks
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  
  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
  
  // Custom styles
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

// ═══════════════════════════════════════════════════════════════════════════════════
//                              🎨 DESIGN TOKENS
// ═══════════════════════════════════════════════════════════════════════════════════

const BASE_DESIGN = {
  borderRadius: 32,
  blurRadius: 18,
  shadowOpacity: 0.25,
  shadowRadius: 20,
  elevation: 10,
  
  // Icon button specific
  iconSize: 48,
  iconBorderRadius: 16,
  
  // Sizes
  sizes: {
    sm: { height: 40, paddingH: 20, fontSize: 13 },
    md: { height: 52, paddingH: 28, fontSize: 15 },
    lg: { height: 60, paddingH: 32, fontSize: 17 },
    xl: { height: 70, paddingH: 40, fontSize: 18 },
  },
  
  // Animation configs
  animation: {
    springConfig: { damping: 12, stiffness: 300, mass: 0.6 },
    springQuick: { damping: 18, stiffness: 400, mass: 0.4 },
    timingFast: 120,
    timingMedium: 200,
    timingSlow: 300,
  },
  
  // 3D Transform values
  transform3D: {
    perspective: 1200,
    hover: {
      rotateY: -8,
      rotateX: 4,
      scale: 1.04,
    },
    press: {
      rotateY: -12,
      rotateX: 6,
      scale: 0.96,
    },
  },
};

// ═══════════════════════════════════════════════════════════════════════════════════
//                              🎭 VARIANT COLORS
// ═══════════════════════════════════════════════════════════════════════════════════

const getVariantColors = (variant: LiquidButtonVariant, isDark: boolean) => {
  const variants = {
    primary: {
      light: {
        gradient: ["#FFFFFF", "#F0F0F5", "#E8E8F0"],
        glow: "#6366F1",
        text: "#000000",
        highlight: "rgba(255,255,255,0.7)",
        glowIntensity: 0.4,
      },
      dark: {
        gradient: ["#4F46E5", "#3730A3", "#1E1B4B"],
        glow: "#818CF8",
        text: "#FFFFFF",
        highlight: "rgba(255,255,255,0.3)",
        glowIntensity: 0.5,
      },
    },
    secondary: {
      light: {
        gradient: ["#F8F8FC", "#EEF0F5", "#E4E7EF"],
        glow: "#8B8DA3",
        text: "#1F2937",
        highlight: "rgba(255,255,255,0.5)",
        glowIntensity: 0.3,
      },
      dark: {
        gradient: ["#374151", "#1F2937", "#111827"],
        glow: "#6B7280",
        text: "#FFFFFF",
        highlight: "rgba(255,255,255,0.2)",
        glowIntensity: 0.35,
      },
    },
    success: {
      light: {
        gradient: ["#DCFCE7", "#BBF7D0", "#86EFAC"],
        glow: "#22C55E",
        text: "#166534",
        highlight: "rgba(255,255,255,0.6)",
        glowIntensity: 0.4,
      },
      dark: {
        gradient: ["#16A34A", "#15803D", "#166534"],
        glow: "#4ADE80",
        text: "#FFFFFF",
        highlight: "rgba(255,255,255,0.25)",
        glowIntensity: 0.5,
      },
    },
    warning: {
      light: {
        gradient: ["#FEF3C7", "#FDE68A", "#FCD34D"],
        glow: "#F59E0B",
        text: "#92400E",
        highlight: "rgba(255,255,255,0.6)",
        glowIntensity: 0.4,
      },
      dark: {
        gradient: ["#D97706", "#B45309", "#92400E"],
        glow: "#FBBF24",
        text: "#FFFFFF",
        highlight: "rgba(255,255,255,0.25)",
        glowIntensity: 0.5,
      },
    },
    danger: {
      light: {
        gradient: ["#FEE2E2", "#FECACA", "#FCA5A5"],
        glow: "#EF4444",
        text: "#991B1B",
        highlight: "rgba(255,255,255,0.6)",
        glowIntensity: 0.4,
      },
      dark: {
        gradient: ["#DC2626", "#B91C1C", "#991B1B"],
        glow: "#F87171",
        text: "#FFFFFF",
        highlight: "rgba(255,255,255,0.25)",
        glowIntensity: 0.5,
      },
    },
    ghost: {
      light: {
        gradient: ["rgba(255,255,255,0.1)", "rgba(255,255,255,0.05)", "rgba(255,255,255,0.02)"],
        glow: "#6366F1",
        text: "#6366F1",
        highlight: "rgba(255,255,255,0.4)",
        glowIntensity: 0.3,
      },
      dark: {
        gradient: ["rgba(255,255,255,0.15)", "rgba(255,255,255,0.08)", "rgba(255,255,255,0.03)"],
        glow: "#818CF8",
        text: "#818CF8",
        highlight: "rgba(255,255,255,0.3)",
        glowIntensity: 0.4,
      },
    },
  };

  return isDark ? variants[variant].dark : variants[variant].light;
};

// ═══════════════════════════════════════════════════════════════════════════════════
//                              💧 LIQUID BUTTON COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════════

const AnimatedBlurView = Animated.createAnimatedComponent(BlurView);

export const LiquidButton = memo(function LiquidButton({
  title,
  children,
  variant = "primary",
  size = "md",
  mode = "default",
  fullWidth = true,
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  onPress,
  onPressIn: onPressInCallback,
  onPressOut: onPressOutCallback,
  accessibilityLabel,
  accessibilityHint,
  style,
  textStyle,
}: LiquidButtonProps) {
  
  const colors = useColors();
  const isDark = colors.background === "#000000" || colors.background === "#0A0A0A" || colors.background.includes("0f0e");
  
  const colorsTheme = getVariantColors(variant, isDark);
  const sizeConfig = BASE_DESIGN.sizes[size];
  const isIconMode = mode === "icon";
  
  const isDisabled = disabled || loading;
  
  // ═══════════════════════════════════════════════════════════════════════════════════
  //                              🎬 ANIMATION VALUES
  // ═══════════════════════════════════════════════════════════════════════════════════
  
  // Main transform values
  const scale = useSharedValue(1);
  const rotateY = useSharedValue(0);
  const rotateX = useSharedValue(0);
  
  // Liquid morphing values
  const borderRadiusAnim = useSharedValue(isIconMode ? BASE_DESIGN.iconBorderRadius : BASE_DESIGN.borderRadius);
  const glowIntensity = useSharedValue(isIconMode ? 0.2 : colorsTheme.glowIntensity);
  const highlightOpacity = useSharedValue(isIconMode ? 0.3 : 0.5);
  const contentOpacity = useSharedValue(1);
  const liquidDistort = useSharedValue(0); // For liquid wobble effect
  
  // Shadow enhancement
  const shadowRadiusAnim = useSharedValue(24);
  const shadowOpacityAnim = useSharedValue(BASE_DESIGN.shadowOpacity);
  
  // ═══════════════════════════════════════════════════════════════════════════════════
  //                              🎬 ANIMATION HANDLERS
  // ═══════════════════════════════════════════════════════════════════════════════════
  
  const handlePressIn = useCallback(() => {
    "worklet";
    const t3d = BASE_DESIGN.transform3D;
    const anim = BASE_DESIGN.animation;
    
    // 3D Press Transform
    scale.value = withSpring(t3d.press.scale, anim.springQuick);
    rotateY.value = withSpring(t3d.press.rotateY, anim.springConfig);
    rotateX.value = withSpring(t3d.press.rotateX, anim.springConfig);
    
    // Liquid Morphing Effect - Increase border radius by 10%
    const newBR = (isIconMode ? BASE_DESIGN.iconBorderRadius : BASE_DESIGN.borderRadius) * 1.10;
    borderRadiusAnim.value = withSpring(newBR, { damping: 15, stiffness: 200 });
    
    // Shadow Enhancement - Increase shadowRadius by 20%
    shadowRadiusAnim.value = withSpring(24 * 1.2, { damping: 12, stiffness: 150 });
    shadowOpacityAnim.value = withSpring(BASE_DESIGN.shadowOpacity * 1.3, { damping: 12, stiffness: 150 });
    
    // Glow Intensification
    glowIntensity.value = withTiming(colorsTheme.glowIntensity * 1.5, { duration: anim.timingFast });
    highlightOpacity.value = withTiming(1, { duration: anim.timingFast });
    
    // Content compression effect
    contentOpacity.value = withTiming(0.92, { duration: anim.timingFast });
    
    // Liquid wobble/distortion
    liquidDistort.value = withSpring(1, { damping: 8, stiffness: 100 });
    
    if (onPressInCallback) onPressInCallback();
  }, [onPressInCallback, isIconMode, colorsTheme.glowIntensity]);
  
  const handlePressOut = useCallback(() => {
    "worklet";
    const anim = BASE_DESIGN.animation;
    
    // Return to default 3D position
    scale.value = withSpring(1, anim.springConfig);
    rotateY.value = withSpring(0, anim.springConfig);
    rotateX.value = withSpring(0, anim.springConfig);
    
    // Return border radius to normal
    borderRadiusAnim.value = withSpring(
      isIconMode ? BASE_DESIGN.iconBorderRadius : BASE_DESIGN.borderRadius,
      { damping: 18, stiffness: 250 }
    );
    
    // Return shadows to normal
    shadowRadiusAnim.value = withSpring(24, { damping: 15, stiffness: 200 });
    shadowOpacityAnim.value = withSpring(BASE_DESIGN.shadowOpacity, { damping: 15, stiffness: 200 });
    
    // Return glow to normal
    glowIntensity.value = withTiming(colorsTheme.glowIntensity, { duration: anim.timingMedium });
    highlightOpacity.value = withTiming(isIconMode ? 0.3 : 0.5, { duration: anim.timingMedium });
    
    // Return content opacity
    contentOpacity.value = withTiming(1, { duration: anim.timingMedium });
    
    // Reset liquid distortion
    liquidDistort.value = withSpring(0, { damping: 12, stiffness: 180 });
    
    if (onPressOutCallback) onPressOutCallback();
  }, [onPressOutCallback, isIconMode, colorsTheme.glowIntensity]);
  
  // ═══════════════════════════════════════════════════════════════════════════════════
  //                              🎨 ANIMATED STYLES
  // ═══════════════════════════════════════════════════════════════════════════════════
  
  const containerAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { perspective: BASE_DESIGN.transform3D.perspective },
        { scale: scale.value },
        { rotateY: `${rotateY.value}deg` },
        { rotateX: `${rotateX.value}deg` },
      ],
    };
  });
  
  const glowAnimatedStyle = useAnimatedStyle(() => {
    return {
      shadowRadius: shadowRadiusAnim.value,
      shadowOpacity: shadowOpacityAnim.value,
      opacity: glowIntensity.value,
    };
  });
  
  const glassBorderAnimatedStyle = useAnimatedStyle(() => {
    return {
      borderRadius: borderRadiusAnim.value,
    };
  });
  
  const contentAnimatedStyle = useAnimatedStyle(() => {
    // Subtle liquid wobble on content
    const wobble = liquidDistort.value * 2;
    return {
      opacity: contentOpacity.value,
      transform: [
        { scale: interpolate(liquidDistort.value, [0, 1], [1, 0.98]) },
      ],
    };
  });
  
  const highlightAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: highlightOpacity.value,
    };
  });
  
  // ═══════════════════════════════════════════════════════════════════════════════════
  //                              🎨 RENDER LAYERS
  // ═══════════════════════════════════════════════════════════════════════════════════
  
  const buttonSize = isIconMode ? BASE_DESIGN.iconSize : sizeConfig.height;
  const buttonRadius = isIconMode ? BASE_DESIGN.iconBorderRadius : BASE_DESIGN.borderRadius;
  
  const renderGlowLayer = () => (
    <Animated.View 
      style={[
        styles.glowContainer, 
        { 
          shadowColor: colorsTheme.glow,
          width: buttonSize,
          height: buttonSize,
          borderRadius: buttonRadius,
        },
        glowAnimatedStyle,
      ]}
    >
      <LinearGradient
        colors={[
          `${colorsTheme.glow}00`,
          `${colorsTheme.glow}60`,
          `${colorsTheme.glow}00`,
        ]}
        style={[styles.glowLayer, { borderRadius: buttonRadius }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
    </Animated.View>
  );
  
  const renderGlassLayer = () => (
    <Animated.View style={[styles.glassContainer, glassBorderAnimatedStyle]}>
      <BlurView
        intensity={variant === "ghost" ? 10 : 20}
        tint={isDark ? "dark" : "light"}
        style={[
          styles.glassLayer,
          {
            borderRadius: buttonRadius,
            borderColor: isDark 
              ? "rgba(255,255,255,0.18)" 
              : "rgba(255,255,255,0.6)",
            borderWidth: 1,
          },
        ]}
      >
        <LinearGradient
          colors={colorsTheme.gradient as [string, string, string]}
          style={[styles.gradientFill, { borderRadius: buttonRadius - 1 }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        />
      </BlurView>
    </Animated.View>
  );
  
  const renderHighlightLayer = () => (
    <Animated.View style={[styles.highlightContainer, highlightAnimatedStyle]}>
      <LinearGradient
        colors={[colorsTheme.highlight, "rgba(255,255,255,0)"]}
        style={[styles.highlightLayer, { borderRadius: buttonRadius }]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.45 }}
        pointerEvents="none"
      />
    </Animated.View>
  );
  
  const renderContent = () => (
    <Animated.View style={[styles.contentContainer, contentAnimatedStyle]}>
      {loading ? (
        <ActivityIndicator color={colorsTheme.text} size="small" />
      ) : (
        <>
          {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}
          {title && !isIconMode && (
            <Text
              style={[styles.text, { color: colorsTheme.text, fontSize: sizeConfig.fontSize }, textStyle]}
            >
              {title}
            </Text>
          )}
          {children}
          {rightIcon && <View style={styles.iconRight}>{rightIcon}</View>}
        </>
      )}
    </Animated.View>
  );
  
  // ═══════════════════════════════════════════════════════════════════════════════════
  //                              🎯 MAIN RENDER
  // ═══════════════════════════════════════════════════════════════════════════════════
  
  return (
    <Animated.View
      style={[
        styles.outerContainer,
        containerAnimatedStyle,
        {
          opacity: isDisabled ? 0.5 : 1,
          alignSelf: fullWidth ? "stretch" : "auto",
          width: isIconMode ? buttonSize : undefined,
          height: buttonSize,
        },
        style,
      ]}
    >
      {/* 1️⃣ Glow Layer (Bottom) - GPU Accelerated Shadow */}
      {renderGlowLayer()}
      
      {/* 2️⃣ Glass Layer (Middle) */}
      {renderGlassLayer()}
      
      {/* 3️⃣ Highlight Layer (Top) */}
      {renderHighlightLayer()}
      
      {/* 4️⃣ Press Layer - Touch Handler */}
      <Animated.View
        style={[
          styles.pressLayer,
          glassBorderAnimatedStyle,
          {
            width: isIconMode ? buttonSize : "100%",
            height: buttonSize,
            paddingHorizontal: isIconMode ? 0 : sizeConfig.paddingH,
          },
        ]}
        onTouchStart={handlePressIn}
        onTouchEnd={() => {
          handlePressOut();
          if (onPress && !isDisabled) onPress();
        }}
        onTouchCancel={handlePressOut}
      >
        {renderContent()}
      </Animated.View>
    </Animated.View>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════════
//                              📦 STYLES
// ═══════════════════════════════════════════════════════════════════════════════════

const styles = StyleSheet.create({
  outerContainer: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  
  glowContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  glowLayer: {
    flex: 1,
  },
  
  glassContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: "hidden",
  },
  glassLayer: {
    flex: 1,
    overflow: "hidden",
  },
  gradientFill: {
    ...StyleSheet.absoluteFillObject,
  },
  
  highlightContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "50%",
    overflow: "hidden",
  },
  highlightLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "100%",
  },
  
  pressLayer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  
  contentContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontWeight: "700",
    textAlign: "center",
    letterSpacing: 0.3,
  },
  iconLeft: { marginRight: 8 },
  iconRight: { marginLeft: 8 },
});

export default LiquidButton;
