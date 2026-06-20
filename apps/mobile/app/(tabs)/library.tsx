import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useCallback, useMemo, memo } from "react";
import {
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useSeriesStore } from "@/store/useSeriesStore";
import { useSeriesList } from "@/hooks/useSeries";
import type { Series } from "@app-types/models";
import { GridCardSkeleton } from "@/components/SkeletonLoader";

const { width } = Dimensions.get("window");
const CARD_W = (width - 48) / 2;

const LibraryCard = memo(function LibraryCard({ item, colors, onToggleSave, isSaved }: {
  item: Series; colors: ReturnType<typeof useColors>; onToggleSave: (id: string) => void; isSaved: boolean;
}) {
  const handlePress = useCallback(() => router.push(`/series/${item.id}`), [item.id]);
  const handleSave = useCallback(() => onToggleSave(item.id), [item.id, onToggleSave]);

  return (
    <TouchableOpacity onPress={handlePress} style={{ width: CARD_W, marginBottom: 16 }}>
      <View style={[styles.cardThumb, { backgroundColor: colors.surface2 }]}>
        <Image
          source={typeof item.coverUrl === "string" ? { uri: item.coverUrl } : item.coverUrl}
          style={[styles.cardImg, { width: CARD_W }]}
          contentFit="cover"
          transition={300}
          cachePolicy="memory-disk"
        />
        <TouchableOpacity
          onPress={handleSave}
          style={[styles.saveBtn, { backgroundColor: isSaved ? colors.primary : "rgba(0,0,0,0.5)" }]}
        >
          <Ionicons name={isSaved ? "bookmark" : "bookmark-outline"} size={14} color={isSaved ? "#000000" : "#ffffff"} />
        </TouchableOpacity>
      </View>
      <Text style={[styles.cardTitle, { color: colors.textPrimary }]} numberOfLines={1}>{item.title}</Text>
      <View style={styles.cardMeta}>
        <Text style={[styles.cardEps, { color: colors.textTertiary }]}>{item.totalEpisodes} حلقة</Text>
        <Ionicons name="star" size={11} color={colors.coin} />
        <Text style={[styles.cardEps, { color: colors.textTertiary }]}>{item.rating}</Text>
      </View>
    </TouchableOpacity>
  );
});

function Empty({ icon, title, sub, colors }: { icon: React.ComponentProps<typeof Ionicons>["name"]; title: string; sub: string; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={64} color={colors.textTertiary} />
      <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>{title}</Text>
      <Text style={[styles.emptySub, { color: colors.textTertiary }]}>{sub}</Text>
    </View>
  );
}

export default function LibraryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data: allSeries, isLoading } = useSeriesList();
  const { savedSeriesIds, toggleSaved, isSaved } = useSeriesStore();

  const savedSeries = useMemo(() => {
    if (!allSeries) return [];
    const saved = allSeries.filter((s) => savedSeriesIds.includes(s.id));
    return saved.length > 0 ? saved : allSeries.slice(0, 4);
  }, [allSeries, savedSeriesIds]);

  const handleToggleSave = useCallback((id: string) => toggleSaved(id), [toggleSaved]);

  const renderItem = useCallback(({ item }: { item: Series }) => (
    <LibraryCard
      item={item}
      colors={colors}
      onToggleSave={handleToggleSave}
      isSaved={isSaved(item.id)}
    />
  ), [colors, handleToggleSave, isSaved]);

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>مكتبتي</Text>
        </View>
        <View style={styles.skeletonGrid}>
          {[0, 1, 2, 3].map((i) => <GridCardSkeleton key={i} width={CARD_W} />)}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>مكتبتي</Text>
      </View>

      {savedSeries.length === 0 ? (
        <Empty icon="bookmark-outline" title="لا توجد مسلسلات محفوظة" sub="أضف مسلسلات إلى مكتبتك لتجدها هنا." colors={colors} />
      ) : (
        <FlashList
          data={savedSeries}
          numColumns={2}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.gridPad, { paddingBottom: 110 }]}
          showsVerticalScrollIndicator={false}
          renderItem={renderItem}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12 },
  headerTitle: { fontSize: 22, fontWeight: "800", textAlign: "right" },
  gridPad: { paddingHorizontal: 16 },
  cardThumb: { height: CARD_W * 1.4, borderRadius: 12, overflow: "hidden", marginBottom: 8 },
  cardImg: { height: CARD_W * 1.4 },
  saveBtn: { position: "absolute", top: 8, right: 8, width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 13, fontWeight: "700", textAlign: "right" },
  cardMeta: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 4 },
  cardEps: { fontSize: 11 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 40 },
  emptyTitle: { fontSize: 18, fontWeight: "800", textAlign: "center" },
  emptySub: { fontSize: 14, textAlign: "center", lineHeight: 22 },
  skeletonGrid: { flexDirection: "row", flexWrap: "wrap", gap: 16, padding: 16 },
});
