/**
 * ╔═══════════════════════════════════════════════════════════════════════════════════╗
 * ║                    🎛️ LIQUID HAMBURGER BUTTON                           ║
 * ║                                                                                 ║
 * ║  Premium hamburger-to-close morphing animation                                   ║
 * ║  Synchronized with Liquid Glass 3D effects                                      ║
 * ╚═══════════════════════════════════════════════════════════════════════════════════╝
 */

import React, { memo, useCallback } from "react";
import { StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  interpolate,
  Easing,
  runOnJS,
} from "react-native-reanimated";
import { useColors } from "@/hooks/useColors";

// ═══════════════════════════════════════════════════════════════════════════════════
//                              🎨 DESIGN TOKENS
// ═══════════════════════════════════════════════════════════════════════════════════

const HAMBURGER_CONFIG = {
  size: 48,
  lineWidth: 22,
  lineHeight: 3,
  lineSpacing: 7,
  borderRadius: 14,
  
  // Animation timing
  duration: 200,
  easing: Easing.bezier(0.4, 0.0, 0.2, 1),
  
  // 3D transform (synced with LiquidButton)
  perspective: 1200,
  pressRotateY: -12,
  pressRotateX: 6,
  pressScale: 0.96,
};

// ═══════════════════════════════════════════════════════════════════════════════════
//                              🎭 COLOR THEMES
// ═══════════════════════════════════════════════════════════════════════════════════

const getThemeColors = (isDark: boolean) => {
  return {
    light: {
      gradient: ["rgba(255,255,255,0.15)", "rgba(255,255,255,0.08)", "rgba(255,255,255,0.03)"],
      glow: "#6366F1",
      line: "#1F2937",
      lineHighlight: "rgba(255,255,255,0.4)",
      border: "rgba(255,255,255,0.5)",
    },
    dark: {
      gradient: ["rgba(255,255,255,0.18)", "rgba(255,255,255,0.10)", "rgba(255,255,255,0.04)"],
      glow: "#818CF8",
      line: "#FFFFFF",
      lineHighlight: "rgba(255,255,255,0.5)",
      border: "rgba(255,255,255,0.15)",
    },
  };
};

// ═══════════════════════════════════════════════════════════════════════════════════
//                              🎬 ANIMATED LINE COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════════

interface AnimatedLineProps {
  lineColor: string;
  isOpen: boolean;
  isPressed: boolean;
}

const AnimatedLine = memo(function AnimatedLine({ lineColor, isOpen, isPressed }: AnimatedLineProps) {
  // Line position offset
  const translateY = useSharedValue(0);
  const rotate = useSharedValue(0);
  const opacity = useSharedValue(1);
  const scaleX = useSharedValue(1);

  // Update animation values based on open state
  React.useEffect(() => {
    if (isOpen) {
      translateY.value = withTiming(HAMBURGER_CONFIG.lineSpacing, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
      rotate.value = withTiming(45, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
      opacity.value = withTiming(0, { duration: HAMBURGER_CONFIG.duration / 2, easing: HAMBURGER_CONFIG.easing });
      scaleX.value = withTiming(0, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
    } else {
      translateY.value = withTiming(0, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
      rotate.value = withTiming(0, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
      opacity.value = withTiming(1, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
      scaleX.value = withTiming(1, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
    }
  }, [isOpen]);

  const lineStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateY: translateY.value },
        { rotate: `${rotate.value}deg` },
        { scaleX: scaleX.value },
      ],
      opacity: opacity.value,
    };
  });

  return (
    <Animated.View style={[styles.line, lineStyle]}>
      <View style={[styles.lineInner, { backgroundColor: lineColor }]} />
    </Animated.View>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════════
//                              🎬 TOP LINE (becomes X)
// ═══════════════════════════════════════════════════════════════════════════════════

interface TopLineProps {
  lineColor: string;
  isOpen: boolean;
  isPressed: boolean;
}

const TopLine = memo(function TopLine({ lineColor, isOpen, isPressed }: TopLineProps) {
  const translateY = useSharedValue(0);
  const rotate = useSharedValue(0);

  React.useEffect(() => {
    if (isOpen) {
      translateY.value = withTiming(HAMBURGER_CONFIG.lineSpacing, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
      // Micro bounce: 0 → 50 → 42 → 45
      rotate.value = withTiming(50, { duration: HAMBURGER_CONFIG.duration * 0.6, easing: HAMBURGER_CONFIG.easing });
    } else {
      translateY.value = withTiming(0, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
      rotate.value = withTiming(0, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
    }
  }, [isOpen]);

  React.useEffect(() => {
    if (isOpen) {
      // Complete micro bounce to final angle
      rotate.value = withSpring(45, { damping: 8, stiffness: 300 });
    }
  }, [isOpen]);

  const lineStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateY: translateY.value },
        { rotate: `${rotate.value}deg` },
      ],
    };
  });

  return (
    <Animated.View style={[styles.line, lineStyle]}>
      <View style={[styles.lineInner, { backgroundColor: lineColor }]} />
    </Animated.View>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════════
//                              🎬 MIDDLE LINE (fades out)
// ═══════════════════════════════════════════════════════════════════════════════════

interface MiddleLineProps {
  lineColor: string;
  isOpen: boolean;
}

const MiddleLine = memo(function MiddleLine({ lineColor, isOpen }: MiddleLineProps) {
  const opacity = useSharedValue(1);
  const scaleX = useSharedValue(1);

  React.useEffect(() => {
    if (isOpen) {
      opacity.value = withTiming(0, { duration: HAMBURGER_CONFIG.duration / 2, easing: HAMBURGER_CONFIG.easing });
      scaleX.value = withTiming(0, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
    } else {
      opacity.value = withTiming(1, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
      scaleX.value = withTiming(1, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
    }
  }, [isOpen]);

  const lineStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value,
      transform: [{ scaleX: scaleX.value }],
    };
  });

  return (
    <Animated.View style={[styles.line, lineStyle]}>
      <View style={[styles.lineInner, { backgroundColor: lineColor }]} />
    </Animated.View>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════════
//                              🎬 BOTTOM LINE (becomes X)
// ═══════════════════════════════════════════════════════════════════════════════════

interface BottomLineProps {
  lineColor: string;
  isOpen: boolean;
}

const BottomLine = memo(function BottomLine({ lineColor, isOpen }: BottomLineProps) {
  const translateY = useSharedValue(0);
  const rotate = useSharedValue(0);

  React.useEffect(() => {
    if (isOpen) {
      translateY.value = withTiming(-HAMBURGER_CONFIG.lineSpacing, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
      // Micro bounce: 0 → -50 → -42 → -45
      rotate.value = withTiming(-50, { duration: HAMBURGER_CONFIG.duration * 0.6, easing: HAMBURGER_CONFIG.easing });
    } else {
      translateY.value = withTiming(0, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
      rotate.value = withTiming(0, { duration: HAMBURGER_CONFIG.duration, easing: HAMBURGER_CONFIG.easing });
    }
  }, [isOpen]);

  React.useEffect(() => {
    if (isOpen) {
      // Complete micro bounce to final angle
      rotate.value = withSpring(-45, { damping: 8, stiffness: 300 });
    }
  }, [isOpen]);

  const lineStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateY: translateY.value },
        { rotate: `${rotate.value}deg` },
      ],
    };
  });

  return (
    <Animated.View style={[styles.line, lineStyle]}>
      <View style={[styles.lineInner, { backgroundColor: lineColor }]} />
    </Animated.View>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════════
//                              🎛️ HAMBURGER BUTTON COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════════

export interface HamburgerButtonProps {
  /** Whether the menu is open */
  isOpen: boolean;
  /** Callback when button is pressed */
  onPress?: () => void;
  /** Callback when press starts */
  onPressIn?: () => void;
  /** Callback when press ends */
  onPressOut?: () => void;
  /** Color for the icon lines */
  lineColor?: string;
  /** Custom size (default: 48) */
  size?: number;
  /** Disabled state */
  disabled?: boolean;
  /** Custom style */
  style?: any;
}

export const HamburgerButton = memo(function HamburgerButton({
  isOpen,
  onPress,
  onPressIn,
  onPressOut,
  lineColor,
  size = HAMBURGER_CONFIG.size,
  disabled = false,
  style,
}: HamburgerButtonProps) {
  const colors = useColors();
  const isDark = colors.background === "#000000" || colors.background === "#0A0A0A" || colors.background.includes("0f0e");
  
  const theme = getThemeColors(isDark);
  const iconColor = lineColor || theme.line;
  
  // ═══════════════════════════════════════════════════════════════════════════════════
  //                              🎬 3D TRANSFORM ANIMATIONS
  // ═══════════════════════════════════════════════════════════════════════════════════
  
  const scale = useSharedValue(1);
  const rotateY = useSharedValue(0);
  const rotateX = useSharedValue(0);
  
  // Glow/shadow animations
  const shadowRadius = useSharedValue(20);
  const shadowOpacity = useSharedValue(0.25);
  const glowIntensity = useSharedValue(0.3);
  
  // Content wobble for liquid effect
  const liquidWobble = useSharedValue(0);
  
  // Dynamic highlight shift (light reflection movement)
  const highlightTranslateX = useSharedValue(0);
  const highlightOpacity = useSharedValue(0.4);
  
  // ═══════════════════════════════════════════════════════════════════════════════════
  //                              🎬 PRESS HANDLERS
  // ═══════════════════════════════════════════════════════════════════════════════════
  
  const handlePressIn = useCallback(() => {
    "worklet";
    // 3D press transform
    scale.value = withSpring(HAMBURGER_CONFIG.pressScale, { damping: 18, stiffness: 400, mass: 0.4 });
    rotateY.value = withSpring(HAMBURGER_CONFIG.pressRotateY, { damping: 12, stiffness: 300, mass: 0.6 });
    rotateX.value = withSpring(HAMBURGER_CONFIG.pressRotateX, { damping: 12, stiffness: 300, mass: 0.6 });
    
    // Enhanced shadow
    shadowRadius.value = withSpring(28, { damping: 12, stiffness: 150 });
    shadowOpacity.value = withSpring(0.35, { damping: 12, stiffness: 150 });
    glowIntensity.value = withTiming(0.5, { duration: 120 });
    
    // Liquid wobble
    liquidWobble.value = withSpring(1, { damping: 8, stiffness: 100 });
    
    // Dynamic highlight shift - light moves across glass
    highlightTranslateX.value = withTiming(2, { duration: 100 });
    highlightOpacity.value = withTiming(0.7, { duration: 80 });
    
    if (onPressIn) runOnJS(onPressIn)();
  }, [onPressIn]);
  
  const handlePressOut = useCallback(() => {
    "worklet";
    // Return to default 3D position
    scale.value = withSpring(1, { damping: 12, stiffness: 300, mass: 0.6 });
    rotateY.value = withSpring(0, { damping: 12, stiffness: 300, mass: 0.6 });
    rotateX.value = withSpring(0, { damping: 12, stiffness: 300, mass: 0.6 });
    
    // Return shadows to normal
    shadowRadius.value = withSpring(20, { damping: 15, stiffness: 200 });
    shadowOpacity.value = withSpring(0.25, { damping: 15, stiffness: 200 });
    glowIntensity.value = withTiming(0.3, { duration: 200 });
    
    // Reset liquid wobble
    liquidWobble.value = withSpring(0, { damping: 12, stiffness: 180 });
    
    // Return highlight to normal position
    highlightTranslateX.value = withTiming(-2, { duration: 150 });
    highlightOpacity.value = withSpring(0.4, { damping: 15, stiffness: 200 });
    
    if (onPressOut) runOnJS(onPressOut)();
  }, [onPressOut, theme]);
  
  const handlePress = useCallback(() => {
    if (onPress && !disabled) {
      onPress();
    }
  }, [onPress, disabled]);
  
  // ═══════════════════════════════════════════════════════════════════════════════════
  //                              🎨 ANIMATED STYLES
  // ═══════════════════════════════════════════════════════════════════════════════════
  
  const containerStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { perspective: HAMBURGER_CONFIG.perspective },
        { scale: scale.value },
        { rotateY: `${rotateY.value}deg` },
        { rotateX: `${rotateX.value}deg` },
      ],
    };
  });
  
  const glowStyle = useAnimatedStyle(() => {
    return {
      shadowRadius: shadowRadius.value,
      shadowOpacity: shadowOpacity.value,
      opacity: glowIntensity.value,
    };
  });
  
  const contentStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { scale: interpolate(liquidWobble.value, [0, 1], [1, 0.96]) },
      ],
    };
  });
  
  const highlightAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: highlightOpacity.value,
      transform: [
        { translateX: highlightTranslateX.value },
      ],
    };
  });
  
  // ═══════════════════════════════════════════════════════════════════════════════════
  //                              🎯 RENDER
  // ═══════════════════════════════════════════════════════════════════════════════════
  
  return (
    <Animated.View
      style={[
        styles.container,
        containerStyle,
        {
          width: size,
          height: size,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {/* Glow Layer */}
      <Animated.View 
        style={[
          styles.glowContainer, 
          { 
            shadowColor: theme.glow,
            width: size,
            height: size,
            borderRadius: HAMBURGER_CONFIG.borderRadius,
          },
          glowStyle,
        ]}
      >
        <LinearGradient
          colors={[`${theme.glow}00`, `${theme.glow}50`, `${theme.glow}00`]}
          style={[styles.glowLayer, { borderRadius: HAMBURGER_CONFIG.borderRadius }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
      </Animated.View>
      
      {/* Glass Layer */}
      <View style={[styles.glassContainer, { borderRadius: HAMBURGER_CONFIG.borderRadius }]}>
        <BlurView
          intensity={15}
          tint={isDark ? "dark" : "light"}
          style={[
            styles.glassLayer,
            {
              borderRadius: HAMBURGER_CONFIG.borderRadius,
              borderColor: theme.border,
            },
          ]}
        >
          <LinearGradient
            colors={theme.gradient as [string, string, string]}
            style={[styles.gradientFill, { borderRadius: HAMBURGER_CONFIG.borderRadius - 1 }]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
          />
        </BlurView>
      </View>
      
      {/* Highlight Layer - Dynamic light reflection */}
      <Animated.View style={[styles.highlightContainer, highlightAnimatedStyle, { borderRadius: HAMBURGER_CONFIG.borderRadius }]}>
        <LinearGradient
          colors={[theme.lineHighlight, "rgba(255,255,255,0)"]}
          style={styles.highlightLayer}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 0.4 }}
          pointerEvents="none"
        />
      </Animated.View>
      
      {/* Press Handler */}
      <Animated.View
        style={[
          styles.pressLayer,
          contentStyle,
          { width: size, height: size },
        ]}
        onTouchStart={handlePressIn}
        onTouchEnd={() => {
          handlePressOut();
          handlePress();
        }}
        onTouchCancel={handlePressOut}
      >
        {/* Hamburger Icon */}
        <View style={styles.iconContainer}>
          <TopLine lineColor={iconColor} isOpen={isOpen} />
          <MiddleLine lineColor={iconColor} isOpen={isOpen} />
          <BottomLine lineColor={iconColor} isOpen={isOpen} />
        </View>
      </Animated.View>
    </Animated.View>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════════
//                              📦 STYLES
// ═══════════════════════════════════════════════════════════════════════════════════

const styles = StyleSheet.create({
  container: {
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
    borderWidth: 1,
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
    alignItems: "center",
    justifyContent: "center",
  },
  
  iconContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: HAMBURGER_CONFIG.lineSpacing,
    height: HAMBURGER_CONFIG.lineSpacing * 2 + HAMBURGER_CONFIG.lineHeight,
  },
  
  line: {
    width: HAMBURGER_CONFIG.lineWidth,
    height: HAMBURGER_CONFIG.lineHeight,
    justifyContent: "center",
  },
  lineInner: {
    width: "100%",
    height: HAMBURGER_CONFIG.lineHeight,
    borderRadius: HAMBURGER_CONFIG.lineHeight / 2,
  },
});

export default HamburgerButton;
