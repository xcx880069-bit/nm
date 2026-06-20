/**
 * HOXBOX - Series Details Screen
 * 
 * شاشة تفاصيل المسلسل مع:
 * - معلومات المسلسل
 * - قائمة الحلقات
 * - مشغل الفيديو
 * - إضافة للمكتبة
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Linking,
  Share,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

import { useColors } from '@/hooks/useColors';
import { useSeriesStore } from '@/store/useSeriesStore';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/api/client';
import { Skeleton as SkeletonLoader } from '@/components/SkeletonLoader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const POSTER_HEIGHT = 400;

interface SeriesDetails {
  id: string;
  title: string;
  description: string;
  posterUrl: string;
  backdropUrl: string;
  genres: string[];
  year: number;
  rating: number;
  viewCount: number;
  episodeCount: number;
  duration: string;
  isPremium: boolean;
  isInWatchlist: boolean;
  episodes: Episode[];
}

interface Episode {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  videoUrl: string;
  duration: number;
  episodeNumber: number;
  seasonNumber: number;
  isPremium: boolean;
  isWatched: boolean;
  watchProgress: number;
}

export default function SeriesDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const { user, isAuthenticated } = useAuth();
  const { toggleSaved, isSaved } = useSeriesStore();
  const isInWatchlist = isSaved(id ?? '');
  
  const [series, setSeries] = useState<SeriesDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSeason, setSelectedSeason] = useState(1);

  useEffect(() => {
    if (id) {
      loadSeriesDetails();
    }
  }, [id]);

  const loadSeriesDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await api.series.getById(id!);
      const transformed: SeriesDetails = {
        id: data.id,
        title: data.title,
        description: data.description || '',
        posterUrl: data.posterUrl || data.coverUrl || data.thumbnail || 'https://picsum.photos/300/450',
        backdropUrl: data.backdropUrl || data.coverUrl || data.thumbnail || 'https://picsum.photos/800/400',
        genres: data.genres || [],
        year: data.year || new Date().getFullYear(),
        rating: data.rating || 0,
        viewCount: data.viewCount || 0,
        episodeCount: data.totalEpisodes || data.episodeCount || 0,
        duration: data.duration || '45 دقيقة',
        isPremium: data.isPremium || false,
        isInWatchlist: data.isInWatchlist || false,
        episodes: (data.episodes || []).map((ep: any) => ({
          id: ep.id,
          title: ep.title || `الحلقة ${ep.episodeNumber || ep.number}`,
          description: ep.description || '',
          thumbnailUrl: ep.thumbnailUrl || ep.thumbnail || `https://picsum.photos/200/120?random=${Math.random()}`,
          videoUrl: ep.videoUrl || '',
          duration: ep.duration || 2700,
          episodeNumber: ep.episodeNumber || ep.number || 1,
          seasonNumber: ep.seasonNumber || ep.season || 1,
          isPremium: ep.isPremium || false,
          isWatched: ep.isWatched || false,
          watchProgress: ep.watchProgress || 0,
        })),
      };
      setSeries(transformed);
    } catch (err) {
      // Warning logged
      setSeries(getMockSeries(id!));
    } finally {
      setLoading(false);
    }
  };

  const handlePlayEpisode = (episode: Episode) => {
    if (episode.isPremium && !user?.isPremium && user?.coinBalance === 0) {
      // Need coins or premium to watch
      router.push('/shop');
      return;
    }
    router.push({
      pathname: '/video-player',
      params: { 
        episodeId: episode.id, 
        seriesId: id,
        videoUrl: episode.videoUrl,
        title: episode.title,
      },
    });
  };

  const handleToggleWatchlist = () => {
    if (!isAuthenticated) {
      router.push('/sign-in');
      return;
    }

    if (series?.isInWatchlist) {
      removeFromWatchlist(series.id);
      setSeries(prev => prev ? { ...prev, isInWatchlist: false } : null);
    } else {
      addToWatchlist(series!.id);
      setSeries(prev => prev ? { ...prev, isInWatchlist: true } : null);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `شاهد ${series?.title} على HOXBOX!\n${process.env.EXPO_PUBLIC_DEEP_LINK_URL || "hoxbox://series/"}${id}`,
        title: series?.title,
      });
    } catch (err) {
      // Error logged
    }
  };

  const handleTrailer = () => {
    // Open trailer URL or show trailer player
    Linking.openURL(`https://www.youtube.com/results?search_query=${encodeURIComponent(series?.title || "")}+trailer`);
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <SkeletonLoader height={POSTER_HEIGHT} />
        <View style={styles.content}>
          <SkeletonLoader height={40} width="70%" />
          <SkeletonLoader height={20} width="40%" style={{ marginTop: 8 }} />
          <SkeletonLoader height={100} style={{ marginTop: 16 }} />
        </View>
      </View>
    );
  }

  if (error || !series) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <Ionicons name="alert-circle-outline" size={64} color={colors.mutedForeground} />
        <Text style={[styles.errorText, { color: colors.foreground }]}>
          {error || 'المسلسل غير موجود'}
        </Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.errorBtn}>
          <Text style={styles.errorBtnText}>العودة للرئيسية</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const seasons = Array.from(new Set(series.episodes.map(e => e.seasonNumber)));
  const filteredEpisodes = series.episodes.filter(e => e.seasonNumber === selectedSeason);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView bounces={false}>
        {/* Hero Section */}
        <View style={styles.heroContainer}>
          <Image
            source={{ uri: series.backdropUrl || series.posterUrl }}
            style={styles.backdrop}
            resizeMode="cover"
          />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.8)', colors.background]}
            style={styles.heroGradient}
          />
          
          {/* Back Button */}
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
              <Ionicons name="share-outline" size={24} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton} onPress={handleToggleWatchlist}>
              <Ionicons
                name={series.isInWatchlist ? 'bookmark' : 'bookmark-outline'}
                size={24}
                color={series.isInWatchlist ? colors.primary : '#fff'}
              />
            </TouchableOpacity>
          </View>

          {/* Poster & Info */}
          <View style={styles.heroContent}>
            <Image source={{ uri: series.posterUrl }} style={styles.poster} />
            <View style={styles.heroInfo}>
              <Text style={styles.title}>{series.title}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.meta}>{series.year}</Text>
                <Text style={styles.metaDot}>•</Text>
                <Text style={styles.meta}>{series.duration}</Text>
                <Text style={styles.metaDot}>•</Text>
                <Text style={styles.meta}>{series.episodeCount} حلقة</Text>
              </View>
              <View style={styles.ratingRow}>
                <Ionicons name="star" size={16} color="#FFD700" />
                <Text style={styles.rating}>{series.rating.toFixed(1)}</Text>
                <Text style={styles.views}>• {series.viewCount.toLocaleString()} مشاهدة</Text>
              </View>
              <View style={styles.genres}>
                {series.genres.slice(0, 3).map((genre, index) => (
                  <View key={index} style={[styles.genreTag, { backgroundColor: colors.primary + '30' }]}>
                    <Text style={[styles.genreText, { color: colors.primary }]}>{genre}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity style={styles.playButton} onPress={() => handlePlayEpisode(series.episodes[0])}>
            <Ionicons name="play" size={24} color="#fff" />
            <Text style={styles.playButtonText}>تشغيل</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.trailerButton} onPress={handleTrailer}>
            <MaterialCommunityIcons name="youtube" size={20} color={colors.primary} />
            <Text style={[styles.trailerButtonText, { color: colors.primary }]}>المقطع الدعائي</Text>
          </TouchableOpacity>
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>القصة</Text>
          <Text style={[styles.description, { color: colors.mutedForeground }]}>
            {series.description}
          </Text>
        </View>

        {/* Seasons & Episodes */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>الحلقات</Text>
          
          {/* Season Selector */}
          {seasons.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.seasonSelector}>
              {seasons.map(season => (
                <TouchableOpacity
                  key={season}
                  style={[
                    styles.seasonButton,
                    selectedSeason === season && { backgroundColor: colors.primary }
                  ]}
                  onPress={() => setSelectedSeason(season)}
                >
                  <Text style={[
                    styles.seasonButtonText,
                    selectedSeason === season && { color: '#000000' }
                  ]}>
                    الموسم {season}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {/* Episodes List */}
          {filteredEpisodes.map((episode) => (
            <TouchableOpacity
              key={episode.id}
              style={[styles.episodeCard, { backgroundColor: colors.card }]}
              onPress={() => handlePlayEpisode(episode)}
            >
              <Image source={{ uri: episode.thumbnailUrl }} style={styles.episodeThumb} />
              <View style={styles.episodeInfo}>
                <View style={styles.episodeHeader}>
                  <Text style={[styles.episodeNumber, { color: colors.mutedForeground }]}>
                    الحلقة {episode.episodeNumber}
                  </Text>
                  {episode.isPremium && (
                    <View style={[styles.premiumBadge, { backgroundColor: colors.primary }]}>
                      <Text style={styles.premiumText}>💎 مدفوع</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.episodeTitle, { color: colors.foreground }]} numberOfLines={2}>
                  {episode.title}
                </Text>
                <View style={styles.episodeMeta}>
                  <Text style={[styles.episodeDuration, { color: colors.mutedForeground }]}>
                    {Math.floor(episode.duration / 60)}:{String(episode.duration % 60).padStart(2, '0')}
                  </Text>
                  {episode.watchProgress > 0 && (
                    <View style={styles.progressContainer}>
                      <View style={[styles.progressBar, { backgroundColor: colors.mutedForeground + '30' }]}>
                        <View 
                          style={[
                            styles.progressFill, 
                            { width: `${episode.watchProgress}%`, backgroundColor: colors.primary }
                          ]} 
                        />
                      </View>
                      <Text style={[styles.progressText, { color: colors.primary }]}>
                        {episode.watchProgress}%
                      </Text>
                    </View>
                  )}
                </View>
              </View>
              <TouchableOpacity style={styles.playIcon}>
                <Ionicons name="play-circle" size={36} color={colors.primary} />
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </View>

        {/* Bottom Padding */}
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

// Mock data for demo
function getMockSeries(id: string): SeriesDetails {
  return {
    id,
    title: 'فجر الحرية',
    description: 'مسلسل درامي يروي قصة مجموعة من الأشخاص الذين يسعون للتحرر من الظلم وال-corruption في مجتمع عربي. يتناول المسلسل قضايا اجتماعية وسياسية بطريقة مشوقة.',
    posterUrl: 'https://picsum.photos/300/450',
    backdropUrl: 'https://picsum.photos/800/400',
    genres: ['دراما', 'أكشن', 'تاريخي'],
    year: 2024,
    rating: 4.5,
    viewCount: 1500000,
    episodeCount: 30,
    duration: '45 دقيقة',
    isPremium: false,
    isInWatchlist: false,
    episodes: Array.from({ length: 10 }, (_, i) => ({
      id: `${id}-ep-${i + 1}`,
      title: `الحلقة ${i + 1}`,
      description: `وصف الحلقة ${i + 1}`,
      thumbnailUrl: `https://picsum.photos/200/120?random=${i}`,
      videoUrl: '',
      duration: 2700 + i * 60,
      episodeNumber: i + 1,
      seasonNumber: 1,
      isPremium: i >= 5,
      isWatched: i < 3,
      watchProgress: i < 3 ? 100 : i === 3 ? 45 : 0,
    })),
  };
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginVertical: 20,
  },
  errorBtn: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  errorBtnText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
  },
  heroContainer: {
    height: POSTER_HEIGHT,
    position: 'relative',
  },
  backdrop: {
    width: SCREEN_WIDTH,
    height: POSTER_HEIGHT,
    position: 'absolute',
  },
  heroGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: POSTER_HEIGHT,
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actions: {
    position: 'absolute',
    top: 50,
    right: 16,
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroContent: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    flexDirection: 'row',
    gap: 16,
  },
  poster: {
    width: 120,
    height: 180,
    borderRadius: 8,
  },
  heroInfo: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  meta: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  metaDot: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    marginHorizontal: 6,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  rating: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 4,
  },
  views: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    marginLeft: 8,
  },
  genres: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genreTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  genreText: {
    fontSize: 12,
    fontWeight: '500',
  },
  content: {
    padding: 16,
  },
  actionButtons: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  playButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E50914',
    paddingVertical: 14,
    borderRadius: 8,
    gap: 8,
  },
  playButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  trailerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  trailerButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
  },
  seasonSelector: {
    marginBottom: 16,
  },
  seasonButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
  },
  seasonButtonText: {
    fontSize: 14,
  },
  episodeCard: {
    flexDirection: 'row',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
  },
  episodeThumb: {
    width: 120,
    height: 80,
  },
  episodeInfo: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
  },
  episodeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  episodeNumber: {
    fontSize: 12,
  },
  premiumBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  premiumText: {
    fontSize: 10,
    color: '#000000',
  },
  episodeTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  episodeMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  episodeDuration: {
    fontSize: 12,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressBar: {
    width: 60,
    height: 4,
    borderRadius: 2,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 10,
    fontWeight: '600',
  },
  playIcon: {
    justifyContent: 'center',
    paddingRight: 12,
  },
});