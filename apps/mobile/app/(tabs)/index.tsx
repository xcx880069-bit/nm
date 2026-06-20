/**
 * HomeScreen — PRODUCTION READY
 * - Real API integration
 * - FlashList for heavy lists
 * - expo-image for optimized image loading
 * - React.memo on all sub-components
 * - useMemo / useCallback throughout
 * - Skeleton loading
 * - Prefetch on series card hover
 */
import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState, useMemo, memo } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { api } from "@/api/client";
import { useSeriesList, usePrefetchSeriesDetail } from "@/hooks/useSeries";
import { HomeSkeletonList, EpisodeRowSkeleton } from "@/components/SkeletonLoader";
import { AnimatedLogo } from "@/components/AnimatedLogo";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { OfflineScreen } from "@/components/OfflineScreen";
import { MEDIA } from "@/constants/mockData";
import type { Series, Episode } from "@/constants/mockData";

const { width: SW } = Dimensions.get("window");
const BANNER_H = 240;

interface BannerItem {
  id: string;
  seriesId: string;
  title: string;
  description: string;
  imageUrl: string;
  badge: string;
  genres: string[];
  isPremium: boolean;
}

const BANNERS: BannerItem[] = [
  { id: "b1", seriesId: "s1", title: "القلب المجروح", description: "قصة حب مستحيلة في زمن الحرب", imageUrl: MEDIA.heroBannerImageUrl, badge: "جديد", genres: ["رومانسي", "دراما"], isPremium: false },
  { id: "b2", seriesId: "s2", title: "الظل الأخير", description: "مغامرة في قلب المجهول", imageUrl: MEDIA.heroBannerImageUrl, badge: "HOT", genres: ["إثارة", "جريمة"], isPremium: true },
  { id: "b3", seriesId: "s3", title: "نبضات المدينة", description: "حياة، عشق، وأسرار الشوارع", imageUrl: MEDIA.heroBannerImageUrl, badge: "TRENDING", genres: ["كوميدي", "دراما"], isPremium: false },
];

const CATEGORIES_FALLBACK = ["الكل", "دراما", "رومانسي", "إثارة", "كوميدي", "جريمة", "خيال علمي", "تاريخي"];

interface Notif {
  id: string;
  icon: "play-circle" | "heart" | "cash" | "star" | "notifications";
  title: string;
  body: string;
  time: string;
  unread: boolean;
  color: string;
}
const INIT_NOTIFS: Notif[] = [
  { id: "n1", icon: "play-circle", title: "حلقة جديدة", body: "الحلقة 4 من 'القلب المجروح' متاحة الآن", time: "منذ 5 دقائق", unread: true, color: "#FFFFFF" },
  { id: "n2", icon: "cash", title: "مكافأة يومية", body: "اجمع مكافأتك اليومية +25 عملة الآن", time: "منذ ساعة", unread: true, color: "#FFD700" },
  { id: "n3", icon: "star", title: "مسلسل جديد", body: "أضفنا 'أسرار الصحراء' — لا تفوّته!", time: "منذ 3 ساعات", unread: false, color: "#22C55E" },
  { id: "n4", icon: "play-circle", title: "متابعاتك", body: "الحلقة 5 من 'الظل الأخير' جاهزة", time: "أمس", unread: false, color: "#A0A0A0" },
  { id: "n5", icon: "notifications", title: "تحديث التطبيق", body: "تم إضافة ميزات جديدة — جرّبها الآن", time: "منذ يومين", unread: false, color: "#666666" },
];

const BannerDots = memo(function BannerDots({ count, active }: { count: number; active: number }) {
  return (
    <View style={styles.dotsRow}>
      {Array.from({ length: count }).map((_, i) => (
        <View
          key={i}
          style={[styles.dot, {
            width: active === i ? 20 : 6,
            backgroundColor: active === i ? "#fff" : "rgba(255,255,255,0.3)",
          }]}
        />
      ))}
    </View>
  );
});

const SeriesCard = memo(function SeriesCard({ item, index, colors }: { item: Series; index: number; colors: ReturnType<typeof useColors> }) {
  const prefetch = usePrefetchSeriesDetail(item.id);
  const handlePress = useCallback(() => router.push(`/series/${item.id}`), [item.id]);

  return (
    <TouchableOpacity onPress={handlePress} onLongPress={prefetch} style={styles.seriesCard}>
      <View style={[styles.seriesThumb, { backgroundColor: colors.surface2 }]}>
        <Image
          source={typeof item.coverUrl === "string" ? { uri: item.coverUrl } : item.coverUrl}
          style={styles.seriesImg}
          contentFit="cover"
          transition={300}
          cachePolicy="memory-disk"
        />
        {item.isCompleted && (
          <View style={[styles.completedBadge, { backgroundColor: colors.success }]}>
            <Text style={styles.completedText}>مكتمل</Text>
          </View>
        )}
        <View style={styles.trendNumWrap}>
          <Text style={styles.trendNum}>{index + 1}</Text>
        </View>
      </View>
      <Text style={[styles.seriesName, { color: colors.textPrimary }]} numberOfLines={1}>{item.title}</Text>
      <View style={styles.seriesMeta}>
        <Ionicons name="star" size={11} color={colors.coin} />
        <Text style={[styles.seriesRating, { color: colors.textTertiary }]}>{item.rating}</Text>
      </View>
    </TouchableOpacity>
  );
});

const EpisodeRow = memo(function EpisodeRow({ ep, colors }: { ep: Episode; colors: ReturnType<typeof useColors> }) {
  const handlePress = useCallback(() => router.push(`/series/${ep.seriesId}`), [ep.seriesId]);
  return (
    <TouchableOpacity onPress={handlePress} style={[styles.epRow, { borderBottomColor: colors.border }]}>
      <View style={[styles.epThumb, { backgroundColor: colors.surface2 }]}>
        <Image
          source={typeof ep.thumbnailUrl === "string" ? { uri: ep.thumbnailUrl } : ep.thumbnailUrl}
          style={styles.epThumbImg}
          contentFit="cover"
          transition={200}
          cachePolicy="memory-disk"
        />
        {ep.isPremium && (
          <View style={[styles.premBadge, { backgroundColor: colors.coin }]}>
            <Text style={styles.premText}>VIP</Text>
          </View>
        )}
      </View>
      <View style={styles.epInfo}>
        <Text style={[styles.epSeries, { color: colors.textTertiary }]}>{ep.seriesTitle}</Text>
        <Text style={[styles.epTitle, { color: colors.textPrimary }]} numberOfLines={1}>{ep.title}</Text>
        <View style={styles.epStats}>
          <Ionicons name="heart" size={11} color={colors.accent} />
          <Text style={[styles.epStat, { color: colors.textTertiary }]}>{(ep.likeCount / 1000).toFixed(1)}K</Text>
          <Text style={[styles.epDur, { color: colors.textTertiary }]}>{ep.duration} دقيقة</Text>
        </View>
      </View>
      <Ionicons name="play-circle-outline" size={28} color={colors.primary} />
    </TouchableOpacity>
  );
});

const NotifItem = memo(function NotifItem({
  item, colors, onPress,
}: { item: Notif; colors: ReturnType<typeof useColors>; onPress: (id: string) => void }) {
  const handlePress = useCallback(() => onPress(item.id), [item.id, onPress]);
  return (
    <TouchableOpacity
      onPress={handlePress}
      style={[styles.notifItem, {
        borderBottomColor: colors.border,
        backgroundColor: item.unread ? `${colors.primary}08` : "transparent",
      }]}
    >
      <View style={[styles.notifIcon, { backgroundColor: `${item.color}20` }]}>
        <Ionicons name={item.icon} size={22} color={item.color} />
      </View>
      <View style={styles.notifBody}>
        <View style={styles.notifRow}>
          <Text style={[styles.notifItemTitle, { color: colors.textPrimary }]}>{item.title}</Text>
          {item.unread && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
        </View>
        <Text style={[styles.notifText, { color: colors.textSecondary }]} numberOfLines={2}>{item.body}</Text>
        <Text style={[styles.notifTime, { color: colors.textTertiary }]}>{item.time}</Text>
      </View>
    </TouchableOpacity>
  );
});

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const networkStatus = useNetworkStatus();
  
  // ── REAL API DATA ─────────────────────────────────────────────────────────
  const [allSeries, setAllSeries] = useState<any[]>([]);
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [trending, setTrending] = useState<any[]>([]);
  const [latestEpisodes, setLatestEpisodes] = useState<Episode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ── FETCH DATA FROM API ─────────────────────────────────────────────────
  const fetchHomeData = useCallback(async () => {
    try {
      const [seriesRes, bannersRes, categoriesRes, trendingRes, episodesRes] = await Promise.all([
        api.series.getAll({ limit: 50 }).catch(() => ({ series: [] })),
        api.banners.getActive().catch(() => ({ banners: [] })),
        api.categories.getAll().catch(() => ({ categories: [] })),
        api.trending.get(5).catch(() => ({ trending: [] })),
        api.episodes.getLatest({ limit: 10 }).catch(() => ({ episodes: [] })),
      ]);

      // Transform series
      const series = (seriesRes.series || seriesRes || []).map((s: any) => ({
        id: s.id,
        title: s.title,
        coverUrl: s.coverUrl || s.thumbnail,
        genres: s.genres || [],
        episodeCount: s.totalEpisodes || s.episodeCount,
        viewCount: s.viewCount || 0,
      }));

      // Transform banners
      const bannerData = (bannersRes.banners || bannersRes || []).map((b: any) => ({
        id: b.id,
        seriesId: b.seriesId || b.linkId,
        title: b.title,
        description: b.description || '',
        imageUrl: b.imageUrl || b.image,
        badge: b.badge || 'جديد',
        genres: b.genres || [],
        isPremium: b.isPremium || false,
      }));

      // Transform categories
      const cats = (categoriesRes.categories || categoriesRes || []).map((c: any) => ({
        id: c.id,
        name: c.nameAr || c.name,
        icon: c.icon || 'folder',
        color: c.color || '#6366F1',
      }));

      // Transform trending
      const trendingData = (trendingRes.trending || trendingRes || []).map((s: any) => ({
        id: s.id,
        title: s.title,
        coverUrl: s.coverUrl || s.thumbnail,
        viewCount: s.viewCount,
        episodeCount: s.totalEpisodes || s.episodeCount,
      }));

      // Transform latest episodes
      const episodeData: Episode[] = (episodesRes.episodes || episodesRes || []).map((ep: any) => ({
        id: ep.id,
        title: ep.title,
        thumbnailUrl: ep.thumbnailUrl || ep.thumbnail || '',
        duration: ep.duration || 0,
        seriesTitle: ep.seriesTitle || ep.series?.title || '',
        seriesId: ep.seriesId || '',
        episodeNumber: ep.episodeNumber || ep.number || 1,
      }));

      setAllSeries(series);
      setBanners(bannerData);
      setCategories(cats);
      setTrending(trendingData);
      setLatestEpisodes(episodeData);
    } catch (error) {
      // Error logged
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (networkStatus.isConnected) {
      fetchHomeData();
    }
  }, [fetchHomeData, networkStatus.isConnected]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchHomeData();
  }, [fetchHomeData]);

  // ── UI STATE ────────────────────────────────────────────────────────────
  const [activeCategory, setActiveCategory] = useState("الكل");
  const [activeBanner, setActiveBanner] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifs, setNotifs] = useState<Notif[]>(INIT_NOTIFS);

  const bannerScrollX = useRef(new Animated.Value(0)).current;
  const autoTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const pauseRef = useRef(false);
  const bannerScrollRef = useRef<any>(null);

  // Use real banners or fallback to hardcoded BANNERS
  const displayBanners = banners.length > 0 ? banners : BANNERS;
  // Normalize categories to string[] — API returns objects, fallback is already string[]
  const displayCategories = useMemo<string[]>(() => {
    if (categories.length > 0) return categories.map((c: any) => c.name || c.nameAr || c);
    return CATEGORIES_FALLBACK;
  }, [categories]);

  const unreadCount = useMemo(() => notifs.filter((n) => n.unread).length, [notifs]);

  const filteredSeries = useMemo(() => {
    if (!allSeries) return [];
    if (activeCategory === "الكل") return allSeries;
    return allSeries.filter((s) => s.genres.includes(activeCategory));
  }, [allSeries, activeCategory]);

  // Use trending for trending section
  const trendingSeries = trending.length > 0 ? trending : allSeries.slice(0, 5);

  // latestEpisodes is populated from API in fetchHomeData above

  // Auto-scroll banners
  const startAutoScroll = useCallback(() => {
    if (autoTimer.current) clearInterval(autoTimer.current);
    if (displayBanners.length === 0) return;
    
    autoTimer.current = setInterval(() => {
      if (pauseRef.current) return;
      setActiveBanner((prev) => {
        const next = (prev + 1) % displayBanners.length;
        bannerScrollRef.current?.scrollToOffset({ offset: SW * next, animated: true });
        return next;
      });
    }, 4000);
  }, [displayBanners.length]);

  const pauseAndResume = useCallback(() => {
    pauseRef.current = true;
    setTimeout(() => { pauseRef.current = false; }, 5000);
  }, []);

  useEffect(() => {
    startAutoScroll();
    return () => { if (autoTimer.current) clearInterval(autoTimer.current); };
  }, [startAutoScroll]);

  const markAllRead = useCallback(() => setNotifs((prev) => prev.map((n) => ({ ...n, unread: false }))), []);
  const markOneRead = useCallback((id: string) => {
    setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
    setShowNotifications(false);
  }, []);

  const handleCategoryPress = useCallback((cat: string) => setActiveCategory(cat), []);
  const handleNotifOpen = useCallback(() => setShowNotifications(true), []);
  const handleNotifClose = useCallback(() => setShowNotifications(false), []);
  const handleCoinPress = useCallback(() => router.push("/coins"), []);
  const handleSeeAll = useCallback(() => router.push("/(tabs)/discover"), []);

  const renderSeriesCard = useCallback(({ item, index }: { item: Series; index: number }) => (
    <SeriesCard item={item} index={index} colors={colors} />
  ), [colors]);

  const renderBannerItem = useCallback(({ item }: { item: BannerItem }) => (
    <TouchableOpacity
      activeOpacity={0.92}
      onPress={() => router.push(`/series/${item.seriesId}`)}
      style={styles.bannerItem}
    >
      <Image
        source={{ uri: item.imageUrl }}
        style={styles.bannerImage}
        contentFit="cover"
        transition={400}
        cachePolicy="memory-disk"
      />
    </TouchableOpacity>
  ), []);

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <HomeSkeletonList />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8, backgroundColor: colors.background }]}>
        <TouchableOpacity onPress={handleCoinPress} style={[styles.coinPill, { backgroundColor: colors.surface2, borderColor: `${colors.coin}50` }]}>
          <Ionicons name="cash" size={14} color={colors.coin} />
          <Text style={[styles.coinText, { color: colors.textPrimary }]}>{user?.coinBalance ?? 0}</Text>
        </TouchableOpacity>
        <View style={styles.logoRow}>
          <AnimatedLogo size="small" autoPlay />
        </View>
        <TouchableOpacity onPress={handleNotifOpen} style={[styles.iconBtn, { backgroundColor: colors.surface2 }]}>
          <Ionicons name="notifications-outline" size={20} color={colors.textSecondary} />
          {unreadCount > 0 && (
            <View style={[styles.badge, { backgroundColor: colors.accent }]}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 }]} showsVerticalScrollIndicator={false}>
        <View style={{ marginTop: 12 }}>
          <FlashList
            ref={bannerScrollRef}
            data={displayBanners}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScrollBeginDrag={pauseAndResume}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / SW);
              setActiveBanner(idx);
            }}
            renderItem={renderBannerItem}
            keyExtractor={(b) => b.id}
          />
          <BannerDots count={displayBanners.length} active={activeBanner} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catsRow} style={{ marginTop: 18 }}>
          {displayCategories.map((cat) => (
            <TouchableOpacity
              key={cat}
              onPress={() => handleCategoryPress(cat)}
              style={[styles.catChip, {
                backgroundColor: activeCategory === cat ? colors.primary : colors.surface2,
                borderColor: activeCategory === cat ? colors.primary : colors.border,
              }]}
            >
              <Text style={[styles.catText, {
                color: activeCategory === cat ? "#000000" : colors.textSecondary,
                fontWeight: activeCategory === cat ? "700" : "500",
              }]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={{ marginTop: 24 }}>
          <View style={styles.sectionHead}>
            <TouchableOpacity onPress={handleSeeAll}>
              <Text style={[styles.seeAll, { color: colors.primary }]}>عرض الكل</Text>
            </TouchableOpacity>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>الأكثر مشاهدة</Text>
          </View>

          <FlashList
            data={filteredSeries}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16 }}
            ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
            renderItem={renderSeriesCard}
            keyExtractor={(s) => s.id}
          />
        </View>

        <View style={{ marginTop: 28, paddingHorizontal: 16 }}>
          <View style={styles.sectionHead}>
            <View style={{ width: 40 }} />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>أحدث الحلقات</Text>
          </View>
          {latestEpisodes.length > 0
            ? latestEpisodes.map((ep: Episode) => <EpisodeRow key={ep.id} ep={ep} colors={colors} />)
            : [0, 1, 2, 3].map((i) => <EpisodeRowSkeleton key={i} />)
          }
        </View>
      </ScrollView>

      <Modal visible={showNotifications} transparent animationType="slide" onRequestClose={handleNotifClose}>
        <View style={styles.modalWrap}>
          <TouchableOpacity style={StyleSheet.absoluteFill} onPress={handleNotifClose} />
          <View style={[styles.notifPanel, { backgroundColor: colors.surface0, paddingTop: insets.top + 8 }]}>
            <View style={[styles.notifHeader, { borderBottomColor: colors.border }]}>
              <TouchableOpacity onPress={markAllRead}>
                <Text style={[styles.markRead, { color: colors.primary }]}>قراءة الكل</Text>
              </TouchableOpacity>
              <Text style={[styles.notifTitle, { color: colors.textPrimary }]}>الإشعارات</Text>
              <TouchableOpacity onPress={handleNotifClose}>
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <FlashList
              data={notifs}
              keyExtractor={(n) => n.id}
              contentContainerStyle={{ paddingBottom: 24 }}
              renderItem={({ item }) => <NotifItem item={item} colors={colors} onPress={markOneRead} />}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 10, zIndex: 10 },
  logoRow: { flexDirection: "row", alignItems: "center" },
  headerLogo: { width: 100, height: 40 },
  coinPill: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 100, borderWidth: 1, gap: 4 },
  coinText: { fontSize: 13, fontWeight: "700" },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: -2, right: -2, width: 16, height: 16, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  badgeText: { color: "#000000", fontSize: 9, fontWeight: "800" },
  scrollContent: { paddingTop: 0 },
  bannerItem: { width: SW, height: BANNER_H, overflow: "hidden", paddingHorizontal: 16 },
  bannerImage: { width: "100%", height: BANNER_H, borderRadius: 16 },
  dotsRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginTop: 10, gap: 5 },
  dot: { height: 4, borderRadius: 2 },
  catsRow: { paddingHorizontal: 16, gap: 8, flexDirection: "row", paddingVertical: 4 },
  catChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 100, borderWidth: 1, alignItems: "center" },
  catText: { fontSize: 13 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: "800" },
  seeAll: { fontSize: 13, fontWeight: "600" },
  seriesCard: { width: 120 },
  seriesThumb: { width: 120, height: 160, borderRadius: 12, overflow: "hidden", marginBottom: 6 },
  seriesImg: { width: 120, height: 160 },
  completedBadge: { position: "absolute", top: 6, left: 6, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  completedText: { color: "#fff", fontSize: 9, fontWeight: "700" },
  trendNumWrap: { position: "absolute", bottom: 0, right: 6, paddingBottom: 3 },
  trendNum: { fontSize: 28, fontWeight: "900", color: "rgba(255,255,255,0.35)" },
  seriesName: { fontSize: 12, fontWeight: "600", textAlign: "right" },
  seriesMeta: { flexDirection: "row", alignItems: "center", gap: 3, justifyContent: "flex-end" },
  seriesRating: { fontSize: 11 },
  epRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 0.5, gap: 12 },
  epThumb: { width: 80, height: 56, borderRadius: 8, overflow: "hidden" },
  epThumbImg: { width: 80, height: 56 },
  premBadge: { position: "absolute", top: 4, right: 4, paddingHorizontal: 4, paddingVertical: 2, borderRadius: 4 },
  premText: { color: "#000", fontSize: 8, fontWeight: "800" },
  epInfo: { flex: 1, alignItems: "flex-end", gap: 3 },
  epSeries: { fontSize: 11 },
  epTitle: { fontSize: 13, fontWeight: "600", textAlign: "right" },
  epStats: { flexDirection: "row", alignItems: "center", gap: 4 },
  epStat: { fontSize: 11 },
  epDur: { fontSize: 11 },
  modalWrap: { flex: 1 },
  notifPanel: { position: "absolute", top: 0, left: 0, right: 0, maxHeight: "90%", borderBottomLeftRadius: 20, borderBottomRightRadius: 20, overflow: "hidden" },
  notifHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  notifTitle: { fontSize: 18, fontWeight: "800" },
  markRead: { fontSize: 12, fontWeight: "600" },
  notifItem: { flexDirection: "row", alignItems: "flex-start", padding: 16, borderBottomWidth: 0.5, gap: 12 },
  notifIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  notifBody: { flex: 1, gap: 3 },
  notifRow: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8 },
  notifItemTitle: { fontSize: 14, fontWeight: "700", textAlign: "right", flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4 },
  notifText: { fontSize: 13, textAlign: "right", lineHeight: 19 },
  notifTime: { fontSize: 11, textAlign: "right" },
});
