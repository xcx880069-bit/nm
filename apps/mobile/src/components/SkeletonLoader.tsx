import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, ViewProps } from 'react-native';

interface SkeletonProps extends ViewProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
}

export function Skeleton({
    width = '100%', height = 16, borderRadius = 8, style, ...props }: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        { width, height, borderRadius, opacity },
        style,
      ]}
      {...props}
    />
  );
}

export function SeriesCardSkeleton() {
  return (
    <View style={styles.card}>
      <Skeleton width={140} height={200} borderRadius={12} />
      <Skeleton width={120} height={14} style={{ marginTop: 8 }} />
    </View>
  );
}

export function EpisodeRowSkeleton() {
  return (
    <View style={styles.row}>
      <Skeleton width={80} height={48} borderRadius={8} />
      <View style={{ flex: 1, gap: 8 }}>
        <Skeleton width="70%" height={14} />
        <Skeleton width="40%" height={12} />
      </View>
    </View>
  );
}

export function GridCardSkeleton() {
  return <SeriesCardSkeleton />;
}

export function HomeSkeletonList() {
  return (
    <View style={styles.list}>
      {Array.from({ length: 4 }).map((_, i) => (
        <SeriesCardSkeleton key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: { backgroundColor: 'rgba(255,255,255,0.12)' },
  card: { marginRight: 12 },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 8 },
  list: { flexDirection: 'row', paddingHorizontal: 16 },
});
