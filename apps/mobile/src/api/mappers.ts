import type { Series, Episode } from '@app-types/models';

export interface ApiSeries {
  id: string;
  title: string;
  description: string;
  coverUrl: string;
  remoteCoverUrl?: string | null;
  genres: string[];
  totalEpisodes?: number;
  freeEpisodes?: number;
  viewCount?: number;
  rating?: number;
  isCompleted?: boolean;
  _count?: { episodes: number };
  episodes?: ApiEpisode[];
}

export interface ApiEpisode {
  id: string;
  seriesId: string;
  title: string;
  description: string;
  thumbnailUrl?: string | null;
  episodeNumber: number;
  duration: number;
  isPremium?: boolean;
  videoUrl: string;
  viewCount?: number;
  series?: { id: string; title: string; coverUrl?: string };
}

export function mapApiSeries(item: ApiSeries): Series {
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    coverUrl: item.coverUrl,
    remoteCoverUrl: item.remoteCoverUrl || item.coverUrl,
    genres: item.genres || [],
    totalEpisodes: item.totalEpisodes ?? item._count?.episodes ?? 0,
    freeEpisodes: item.freeEpisodes ?? 3,
    viewCount: item.viewCount ?? 0,
    rating: item.rating ?? 0,
    isCompleted: item.isCompleted ?? false,
  };
}

export function mapApiEpisode(item: ApiEpisode, seriesTitle = ''): Episode {
  return {
    id: item.id,
    seriesId: item.seriesId,
    seriesTitle: item.series?.title || seriesTitle,
    title: item.title,
    description: item.description,
    thumbnailUrl: item.thumbnailUrl || item.series?.coverUrl || '',
    episodeNumber: item.episodeNumber,
    duration: item.duration,
    isPremium: item.isPremium ?? false,
    isUnlocked: !(item.isPremium ?? false),
    unlockCost: item.isPremium ? 50 : 0,
    likeCount: 0,
    shareCount: 0,
    videoUrl: item.videoUrl,
  };
}

export function unwrapApiData<T>(payload: unknown): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}
