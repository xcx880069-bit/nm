/**
 * HOXBOX - Search Screen
 * 
 * شاشة البحث مع:
 * - بحث سريع
 * - فلترة النتائج
 * - اقتراحات
 * - سجل البحث
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Keyboard,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons, Feather } from '@expo/vector-icons';

import { useColors } from '@/hooks/useColors';
import { api } from '@/api/client';
import { mapApiSeries, type ApiSeries } from '@/api/mappers';
import { SeriesCardSkeleton } from '@/components/SkeletonLoader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface SearchResult {
  id: string;
  title: string;
  posterUrl: string;
  year: number;
  genres: string[];
  rating: number;
  type: 'series' | 'movie';
}

interface SearchHistory {
  id: string;
  query: string;
  timestamp: number;
}

const TRENDING_SEARCHES = [
  'فجر الحرية',
  'صرخة القلب',
  'في الظلام',
  'العد التنازلي',
  'السرداب',
];

const CATEGORIES = [
  { id: 'all', name: 'الكل', icon: 'apps' },
  { id: 'دراما', name: 'دراما', icon: 'drama-masks' },
  { id: 'أكشن', name: 'أكشن', icon: 'sword' },
  { id: 'كوميدي', name: 'كوميدي', icon: 'emoticon' },
  { id: 'رعب', name: 'رعب', icon: 'ghost' },
  { id: 'وثائقي', name: 'وثائقي', icon: 'file-document' },
];

export default function SearchScreen() {
  const colors = useColors();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchHistory, setSearchHistory] = useState<SearchHistory[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    loadSearchHistory();
  }, []);

  useEffect(() => {
    if (query.length >= 2) {
      const timer = setTimeout(() => {
        performSearch(query);
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setResults([]);
      setShowResults(false);
    }
  }, [query, selectedCategory]);

  const loadSearchHistory = async () => {
    // Load from storage
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const history = await AsyncStorage.getItem('@hoxbox_search_history');
      if (history) {
        const parsed = JSON.parse(history);
        setSearchHistory(parsed);
        setRecentSearches(parsed.map((h: SearchHistory) => h.query));
      }
    } catch (err) {
      // Warning logged
    }
  };

  const saveSearchHistory = async (searchQuery: string) => {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const newEntry: SearchHistory = {
        id: Date.now().toString(),
        query: searchQuery,
        timestamp: Date.now(),
      };
      const updated = [newEntry, ...searchHistory.filter(h => h.query !== searchQuery)].slice(0, 10);
      await AsyncStorage.setItem('@hoxbox_search_history', JSON.stringify(updated));
      setSearchHistory(updated);
      setRecentSearches(updated.map(h => h.query));
    } catch (err) {
      // Warning logged
    }
  };

  const performSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;

    try {
      setLoading(true);
      setShowResults(true);

      const response = await api.search.search(searchQuery.trim(), 'series');
      const items = (response.series || []).map((item: ApiSeries) => ({
        id: item.id,
        title: item.title,
        posterUrl: item.coverUrl,
        year: new Date().getFullYear(),
        genres: item.genres || [],
        rating: item.rating || 0,
        type: 'series' as const,
      }));

      setResults(items);
      await saveSearchHistory(searchQuery);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (text: string) => {
    setQuery(text);
  };

  const handleSubmit = () => {
    if (query.trim()) {
      saveSearchHistory(query.trim());
      performSearch(query.trim());
      Keyboard.dismiss();
    }
  };

  const handleClearHistory = async () => {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.removeItem('@hoxbox_search_history');
      setSearchHistory([]);
      setRecentSearches([]);
    } catch (err) {
      // Warning logged
    }
  };

  const handleResultPress = (item: SearchResult) => {
    if (query) {
      saveSearchHistory(query);
    }
    router.push(`/series-details?id=${item.id}`);
  };

  const handleTrendingPress = (item: string) => {
    setQuery(item);
    performSearch(item);
  };

  const renderResultItem = ({ item }: { item: SearchResult }) => (
    <TouchableOpacity
      style={[styles.resultItem, { backgroundColor: colors.card }]}
      onPress={() => handleResultPress(item)}
    >
      <View style={styles.resultPoster}>
        <Text style={styles.resultPosterText}>🎬</Text>
      </View>
      <View style={styles.resultInfo}>
        <Text style={[styles.resultTitle, { color: colors.foreground }]} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={[styles.resultMeta, { color: colors.mutedForeground }]}>
          {item.year} • {item.genres.slice(0, 2).join(' • ')}
        </Text>
        <View style={styles.resultRating}>
          <Ionicons name="star" size={12} color="#FFD700" />
          <Text style={[styles.resultRatingText, { color: colors.mutedForeground }]}>
            {item.rating.toFixed(1)}
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.mutedForeground} />
    </TouchableOpacity>
  );

  const renderHistoryItem = ({ item }: { item: string }) => (
    <TouchableOpacity
      style={[styles.historyItem, { backgroundColor: colors.card }]}
      onPress={() => {
        setQuery(item);
        performSearch(item);
      }}
    >
      <Ionicons name="time-outline" size={18} color={colors.mutedForeground} />
      <Text style={[styles.historyText, { color: colors.foreground }]}>{item}</Text>
      <TouchableOpacity
        style={styles.historyRemove}
        onPress={() => {
          setSearchHistory(prev => prev.filter(h => h.query !== item));
          setRecentSearches(prev => prev.filter(q => q !== item));
        }}
      >
        <Ionicons name="close" size={16} color={colors.mutedForeground} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Search Header */}
      <View style={styles.header}>
        <View style={[styles.searchBar, { backgroundColor: colors.card }]}>
          <Ionicons name="search" size={20} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="ابحث عن مسلسلات وأفلام..."
            placeholderTextColor={colors.mutedForeground}
            value={query}
            onChangeText={handleSearch}
            onSubmitEditing={handleSubmit}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={20} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => router.back()}
        >
          <Text style={[styles.cancelText, { color: colors.primary }]}>إلغاء</Text>
        </TouchableOpacity>
      </View>

      {/* Category Filter */}
      <View style={styles.categoriesContainer}>
        <FlatList
          horizontal
          data={CATEGORIES}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesList}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.categoryButton,
                selectedCategory === item.id && { backgroundColor: colors.primary },
              ]}
              onPress={() => setSelectedCategory(item.id)}
            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === item.id && { color: '#000000' },
                ]}
              >
                {item.name}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : showResults ? (
        // Search Results
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={renderResultItem}
          contentContainerStyle={styles.resultsList}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="search-outline" size={64} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                لا توجد نتائج
              </Text>
            </View>
          }
        />
      ) : (
        // Initial State
        <View style={styles.initialContainer}>
          {/* Recent Searches */}
          {recentSearches.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
                  عمليات البحث الأخيرة
                </Text>
                <TouchableOpacity onPress={handleClearHistory}>
                  <Text style={[styles.clearText, { color: colors.primary }]}>
                    مسح الكل
                  </Text>
                </TouchableOpacity>
              </View>
              <FlatList
                data={recentSearches}
                keyExtractor={(item) => item}
                renderItem={renderHistoryItem}
                scrollEnabled={false}
              />
            </View>
          )}

          {/* Trending Searches */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              🔥 عمليات البحث الرائجة
            </Text>
            <View style={styles.trendingContainer}>
              {TRENDING_SEARCHES.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={[styles.trendingItem, { backgroundColor: colors.card }]}
                  onPress={() => handleTrendingPress(item)}
                >
                  <Text style={[styles.trendingText, { color: colors.foreground }]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Categories Quick Access */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              📂 التصنيفات
            </Text>
            <View style={styles.categoriesGrid}>
              {CATEGORIES.filter(c => c.id !== 'all').map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.categoryCard, { backgroundColor: colors.card }]}
                  onPress={() => setSelectedCategory(item.id)}
                >
                  <Ionicons
                    name={item.icon as any}
                    size={28}
                    color={colors.primary}
                  />
                  <Text style={[styles.categoryCardText, { color: colors.foreground }]}>
                    {item.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

// Mock results for demo
function getMockResults(query: string): SearchResult[] {
  return [
    {
      id: '1',
      title: `مسلسل ${query}`,
      posterUrl: 'https://picsum.photos/100/150',
      year: 2024,
      genres: ['دراما', 'أكشن'],
      rating: 4.5,
      type: 'series',
    },
    {
      id: '2',
      title: `فيلم ${query}`,
      posterUrl: 'https://picsum.photos/100/150?2',
      year: 2023,
      genres: ['رعب'],
      rating: 3.8,
      type: 'movie',
    },
  ];
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingTop: 60,
    gap: 12,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 22,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    height: '100%',
  },
  cancelButton: {
    paddingHorizontal: 8,
  },
  cancelText: {
    fontSize: 16,
    fontWeight: '500',
  },
  categoriesContainer: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(128,128,128,0.2)',
  },
  categoriesList: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultsList: {
    padding: 16,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    gap: 12,
  },
  resultPoster: {
    width: 60,
    height: 80,
    borderRadius: 8,
    backgroundColor: 'rgba(128,128,128,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultPosterText: {
    fontSize: 24,
  },
  resultInfo: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  resultMeta: {
    fontSize: 12,
    marginBottom: 4,
  },
  resultRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  resultRatingText: {
    fontSize: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
  },
  initialContainer: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  clearText: {
    fontSize: 14,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    gap: 12,
  },
  historyText: {
    flex: 1,
    fontSize: 14,
  },
  historyRemove: {
    padding: 4,
  },
  trendingContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  trendingItem: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  trendingText: {
    fontSize: 14,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  categoryCard: {
    width: (SCREEN_WIDTH - 64) / 2,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  categoryCardText: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 8,
  },
});