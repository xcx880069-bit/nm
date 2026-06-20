import React from 'react';
import { StyleSheet, Text, View, ViewProps } from 'react-native';

interface HoxboxLogoProps extends ViewProps {
  size?: number;
}

export function HoxboxLogo({ size = 48, style, ...props }: HoxboxLogoProps) {
  return (
    <View style={[styles.container, style]} {...props}>
      <View style={[styles.mark, { width: size, height: size, borderRadius: size / 4 }]}>
        <Text style={[styles.markText, { fontSize: size * 0.45 }]}>H</Text>
      </View>
      <Text style={styles.label}>HOXBOX</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: {
    backgroundColor: '#6366F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  markText: { color: '#fff', fontWeight: '800' },
  label: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
