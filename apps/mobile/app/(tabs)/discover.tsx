import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useState, useMemo, useCallback, memo } from "react";
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import type { Series } from "@app-types/models";
import { useSeriesList, useSeriesSearch, usePrefetchSeriesDetail, useCategories } from "@/hooks/useSeries";
import { GridCardSkeleton } from "@/components/SkeletonLoader";

const { width } = Dimensions.get("window");
const CARD_WIDTH = (width - 48) / 2;

const SeriesGridCard = memo(function SeriesGridCard({ item, colors }: { item: Series; colors: ReturnType<typeof useColors> }) {
  const prefetch = usePrefetchSeriesDetail(item.id);
  const handlePress = useCallback(() => router.push(`/series/${item.id}`), [item.id]);

  return (
    <TouchableOpacity
      onPress={handlePress}
      onLongPress={prefetch}
      style={[styles.card, { width: CARD_WIDTH }]}
    >
      <View style={[styles.cardThumb, { backgroundColor: colors.surface2 }]}>
        <Image
          source={typeof item.coverUrl === "string" ? { uri: item.coverUrl } : item.coverUrl}
          style={styles.cardImage}
          contentFit="cover"
          transition={300}
          cachePolicy="memory-disk"
        />
        {item.isCompleted && (
          <View style={[styles.completedBadge, { backgroundColor: colors.success }]}>
            <Text style={styles.completedText}>مكتمل</Text>
          </View>
        )}
      </View>
      <View style={styles.cardMeta}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]} numberOfLines={1}>{item.title}</Text>
        <View style={styles.cardRow}>
          <Ionicons name="star" size={11} color={colors.coin} />
          <Text style={[styles.cardRating, { color: colors.textTertiary }]}>{item.rating}</Text>
          <Text style={[styles.cardEps, { color: colors.textTertiary }]}>{item.totalEpisodes} حلقة</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
});

export default function DiscoverScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("الكل");

  const { data: categories = ['الكل'] } = useCategories();
  const { data: browseData, isLoading: browseLoading } = useSeriesList({
    category: activeCategory !== 'الكل' ? activeCategory : undefined,
    limit: 40,
  });
  const { data: searchData, isLoading: searchLoading } = useSeriesSearch(search);
  const isLoading = search.trim() ? searchLoading : browseLoading;

  const filtered = useMemo(() => {
    const items = search.trim() ? (searchData?.items || []) : (browseData?.items || []);
    if (activeCategory === "الكل") return items;
    return items.filter((s) => s.genres.includes(activeCategory));
  }, [searchData, browseData, activeCategory, search]);

  const handleClearSearch = useCallback(() => setSearch(""), []);
  const handleCategoryPress = useCallback((cat: string) => setActiveCategory(cat), []);

  const renderItem = useCallback(({ item }: { item: Series }) => (
    <SeriesGridCard item={item} colors={colors} />
  ), [colors]);

  const ListHeader = useMemo(() => (
    <View style={styles.listHeader}>
      <View style={[styles.heroBanner, { backgroundColor: colors.primaryDark }]}>
        <View style={styles.heroGlow} />
        <Text style={styles.heroTitle}>أروع المسلسلات العربية</Text>
        <Text style={styles.heroSub}>اكتشف جديد الدراما</Text>
      </View>

      <View style={[styles.searchBar, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
        <Ionicons name="search" size={18} color={colors.textTertiary} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="ابحث عن مسلسل..."
          placeholderTextColor={colors.textTertiary}
          style={[styles.searchInput, { color: colors.textPrimary }]}
          textAlign="right"
        />
        {!!search && (
          <TouchableOpacity onPress={handleClearSearch}>
            <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesRow}>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat}
            onPress={() => handleCategoryPress(cat)}
            style={[styles.chip, {
              backgroundColor: activeCategory === cat ? colors.primary : colors.surface2,
              borderColor: activeCategory === cat ? colors.primary : colors.border,
            }]}
          >
            <Text style={[styles.chipText, { color: activeCategory === cat ? "#000000" : colors.textSecondary }]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.resultsHeader}>
        <Text style={[styles.resultsCount, { color: colors.textTertiary }]}>{filtered.length} مسلسل</Text>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          {activeCategory === "الكل" ? "جميع المسلسلات" : activeCategory}
        </Text>
      </View>

      {filtered.length === 0 && !isLoading && (
        <View style={styles.emptyState}>
          <Ionicons name="search-outline" size={52} color={colors.textTertiary} />
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>لا توجد نتائج</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textTertiary }]}>جرب تصنيفاً آخر</Text>
        </View>
      )}

      {isLoading && (
        <View style={styles.skeletonGrid}>
          {[0, 1, 2, 3].map((i) => <GridCardSkeleton key={i} width={CARD_WIDTH} />)}
        </View>
      )}
    </View>
  ), [colors, search, activeCategory, filtered.length, isLoading, handleClearSearch, handleCategoryPress]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>استكشاف</Text>
      </View>

      <FlashList
        data={isLoading ? [] : filtered}
        numColumns={2}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.listContent, { paddingBottom: 100 }]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={ListHeader}
        renderItem={renderItem}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12 },
  headerTitle: { fontSize: 22, fontWeight: "800", textAlign: "right" },
  listContent: { paddingHorizontal: 16 },
  listHeader: { gap: 16, marginBottom: 16 },
  heroBanner: { height: 150, borderRadius: 16, padding: 20, justifyContent: "flex-end", overflow: "hidden" },
  heroGlow: { position: "absolute", top: -40, right: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: "rgba(179, 79, 255, 0.3)" },
  heroTitle: { color: "#fff", fontSize: 20, fontWeight: "800", textAlign: "right" },
  heroSub: { color: "rgba(255,255,255,0.6)", fontSize: 13, textAlign: "right" },
  searchBar: { flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, height: 46, gap: 10 },
  searchInput: { flex: 1, fontSize: 14, height: 46 },
  categoriesRow: { gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 100, borderWidth: 1 },
  chipText: { fontSize: 13, fontWeight: "600" },
  resultsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  resultsCount: { fontSize: 12 },
  sectionTitle: { fontSize: 16, fontWeight: "700" },
  emptyState: { alignItems: "center", paddingVertical: 40, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: "700" },
  emptySubtitle: { fontSize: 13 },
  skeletonGrid: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  card: { marginBottom: 16 },
  cardThumb: { height: CARD_WIDTH * 1.4, borderRadius: 12, overflow: "hidden", marginBottom: 8 },
  cardImage: { width: CARD_WIDTH, height: CARD_WIDTH * 1.4 },
  completedBadge: { position: "absolute", top: 6, left: 6, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  completedText: { color: "#fff", fontSize: 9, fontWeight: "700" },
  cardMeta: { gap: 4 },
  cardTitle: { fontSize: 13, fontWeight: "700", textAlign: "right" },
  cardRow: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 4 },
  cardRating: { fontSize: 11 },
  cardEps: { fontSize: 11 },
});
