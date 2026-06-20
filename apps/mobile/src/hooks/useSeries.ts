import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api/client';
import { mapApiEpisode, mapApiSeries, type ApiEpisode, type ApiSeries } from '@/api/mappers';
import type { Series, Episode } from '@app-types/models';

const STALE_TIME_SERIES = 1000 * 60 * 10;
const STALE_TIME_EPISODES = 1000 * 60 * 5;
const STALE_TIME_FEATURED = 1000 * 60 * 15;

export interface SeriesFilters {
  category?: string;
  search?: string;
  sortBy?: 'views' | 'rating' | 'newest' | 'title';
  page?: number;
  limit?: number;
}

function mapSort(sortBy?: SeriesFilters['sortBy']) {
  switch (sortBy) {
    case 'views':
      return 'popular';
    case 'rating':
      return 'rating';
    case 'newest':
    default:
      return 'newest';
  }
}

export function useSeriesList(filters: SeriesFilters = {}) {
  return useQuery({
    queryKey: ['series', 'list', filters],
    queryFn: async () => {
      const { category, search, limit = 20, page = 1, sortBy } = filters;
      const response = await api.series.getAll({
        page,
        limit,
        genre: category && category !== 'الكل' ? category : undefined,
        search: search?.trim() || undefined,
        sort: mapSort(sortBy),
      });

      const items = (response.series || []).map((item: ApiSeries) => mapApiSeries(item));
      const pagination = response.pagination || {
        page,
        limit,
        total: items.length,
        totalPages: 1,
      };

      return {
        items,
        total: pagination.total,
        page: pagination.page,
        limit: pagination.limit,
        hasMore: pagination.page < pagination.totalPages,
      };
    },
    staleTime: STALE_TIME_SERIES,
    placeholderData: (prev) => prev,
  });
}

export function useFeaturedSeries() {
  return useQuery({
    queryKey: ['series', 'featured'],
    queryFn: async () => {
      const trending = await api.trending.get(8);
      const list = Array.isArray(trending) ? trending : trending?.series || trending?.items || [];
      return list.map((item: ApiSeries) => mapApiSeries(item));
    },
    staleTime: STALE_TIME_FEATURED,
  });
}

export function useSeriesById(id: string) {
  return useQuery({
    queryKey: ['series', 'detail', id],
    queryFn: async () => {
      const detail = await api.series.getById(id);
      return mapApiSeries(detail as ApiSeries);
    },
    staleTime: STALE_TIME_SERIES,
    enabled: Boolean(id),
  });
}

export function useEpisodesForSeries(seriesId: string, page = 1) {
  return useQuery({
    queryKey: ['series', 'episodes', seriesId, page],
    queryFn: async () => {
      const detail = await api.series.getById(seriesId);
      const episodes = ((detail as ApiSeries).episodes || []) as ApiEpisode[];
      const limit = 20;
      const start = (page - 1) * limit;
      const mapped = episodes.map((ep) => mapApiEpisode(ep, (detail as ApiSeries).title));
      return {
        items: mapped.slice(start, start + limit),
        total: mapped.length,
        page,
        limit,
        hasMore: start + limit < mapped.length,
      };
    },
    staleTime: STALE_TIME_EPISODES,
    enabled: Boolean(seriesId),
  });
}

export function useSeriesSearch(query: string, page = 1) {
  return useQuery({
    queryKey: ['series', 'search', query, page],
    queryFn: async () => {
      if (!query.trim()) {
        return { items: [], total: 0, page: 1, limit: 20, hasMore: false };
      }

      const response = await api.search.search(query.trim(), 'series');
      const items = (response.series || []).map((item: ApiSeries) => mapApiSeries(item));
      const limit = 20;
      const start = (page - 1) * limit;

      return {
        items: items.slice(start, start + limit),
        total: response.total ?? items.length,
        page,
        limit,
        hasMore: start + limit < items.length,
      };
    },
    staleTime: 1000 * 60 * 2,
    enabled: Boolean(query.trim()),
    placeholderData: (prev) => prev,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const categories = await api.categories.getAll();
      const list = Array.isArray(categories) ? categories : categories?.categories || [];
      return ['الكل', ...list.map((c: { nameAr?: string; name?: string }) => c.nameAr || c.name)];
    },
    staleTime: STALE_TIME_SERIES,
  });
}

export function useUnlockEpisode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ episodeId, method }: { episodeId: string; seriesId: string; method?: 'coins' | 'ad' }) => {
      if (method === 'ad') {
        return api.episodes.unlockWithAd(episodeId, 'pending-ad-watch');
      }
      return api.episodes.unlockWithCoins(episodeId);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['series', 'episodes', variables.seriesId] });
    },
  });
}

export function useRecordWatch() {
  return useMutation({
    mutationFn: async ({ episodeId, watchDuration }: { episodeId: string; watchDuration: number }) => {
      await api.episodes.recordWatch(episodeId, watchDuration);
    },
  });
}

export function usePrefetchSeriesDetail(seriesId: string) {
  const qc = useQueryClient();
  return () => {
    void qc.prefetchQuery({
      queryKey: ['series', 'detail', seriesId],
      queryFn: async () => mapApiSeries((await api.series.getById(seriesId)) as ApiSeries),
      staleTime: STALE_TIME_SERIES,
    });
    void qc.prefetchQuery({
      queryKey: ['series', 'episodes', seriesId, 1],
      queryFn: async () => {
        const detail = (await api.series.getById(seriesId)) as ApiSeries;
        const episodes = (detail.episodes || []).map((ep) => mapApiEpisode(ep, detail.title));
        return { items: episodes.slice(0, 20), total: episodes.length, page: 1, limit: 20, hasMore: episodes.length > 20 };
      },
      staleTime: STALE_TIME_EPISODES,
    });
  };
}

export type { Series, Episode };
