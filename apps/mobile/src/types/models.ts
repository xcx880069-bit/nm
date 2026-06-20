export interface Series {
  id: string;
  title: string;
  description: string;
  coverUrl: string | number;
  remoteCoverUrl: string;
  genres: string[];
  totalEpisodes: number;
  freeEpisodes: number;
  viewCount: number;
  rating: number;
  isCompleted: boolean;
}

export interface Episode {
  id: string;
  seriesId: string;
  seriesTitle: string;
  title: string;
  description: string;
  thumbnailUrl: string | number;
  episodeNumber: number;
  duration: number;
  isPremium: boolean;
  isUnlocked: boolean;
  unlockCost: number;
  likeCount: number;
  shareCount: number;
  videoUrl: string;
}

export interface CoinTransaction {
  id: string;
  amount: number;
  description: string;
  date: string;
  type: "credit" | "debit";
}

export interface WatchRecord {
  episodeId: string;
  seriesId: string;
  watchedAt: number;
  positionMs: number;
}

export interface LikeRecord {
  episodeId: string;
  likedAt: number;
}

export interface RatingRecord {
  seriesId: string;
  rating: number;
  ratedAt: number;
}

export interface CoinPackage {
  id: string;
  label: string;
  coins: number;
  price: number;
  emoji: string;
  bestValue: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  coinBalance: number;
  avatarInitial: string;
}
