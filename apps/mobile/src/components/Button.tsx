import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'small' | 'medium' | 'large';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  testID?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  fullWidth = false,
  testID = 'button',
  leftIcon,
  rightIcon,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      testID={testID}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        styles[size],
        fullWidth && styles.fullWidth,
        (pressed || isDisabled) && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <View style={styles.content}>
          {leftIcon}
          <Text style={[styles.text, styles[`${variant}Text` as keyof typeof styles] as ViewStyle]}>
            {title}
          </Text>
          {rightIcon}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  primary: { backgroundColor: '#6366F1' },
  secondary: { backgroundColor: '#334155' },
  outline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#6366F1' },
  ghost: { backgroundColor: 'transparent' },
  danger: { backgroundColor: '#EF4444' },
  small: { paddingHorizontal: 12, paddingVertical: 8 },
  medium: { paddingHorizontal: 16, paddingVertical: 12 },
  large: { paddingHorizontal: 20, paddingVertical: 16 },
  fullWidth: { width: '100%' },
  pressed: { opacity: 0.7 },
  text: { fontWeight: '600', fontSize: 15 },
  primaryText: { color: '#fff' },
  secondaryText: { color: '#fff' },
  outlineText: { color: '#6366F1' },
  ghostText: { color: '#6366F1' },
  dangerText: { color: '#fff' },
});
