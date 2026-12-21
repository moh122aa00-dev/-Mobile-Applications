export type MediaType = 'anime' | 'manga';

export type ApiSource = 'jikan' | 'anilist' | 'cache';

export type ListStatus =
  | 'watching'
  | 'reading'
  | 'completed'
  | 'plan'
  | 'on_hold'
  | 'dropped';

export type MediaSortOption = 'score' | 'popularity' | 'favorites' | 'newest' | 'title';

export type MediaFilterStatus = 'all' | 'airing' | 'complete' | 'upcoming';

export interface Genre {
  id: number;
  name: string;
}

export interface MediaPerson {
  id: number;
  name: string;
  role?: string;
}

export interface MediaItem {
  /** Canonical ID (uses MyAnimeList ID whenever available across Jikan & AniList) */
  id: number;
  /** AniList ID if fetched from AniList fallback */
  anilistId?: number;
  type: MediaType;
  title: string;
  titleEnglish?: string;
  titleJapanese?: string;
  synopsis: string;
  posterUrl: string;
  bannerUrl?: string;
  score: number | null;
  scoredBy?: number;
  rank?: number | null;
  popularity?: number | null;
  members?: number | null;
  favorites?: number | null;
  year: number | null;
  season?: string | null;
  status: string;
  format?: string;
  episodes: number | null;
  chapters: number | null;
  volumes: number | null;
  duration?: string | null;
  rating?: string | null;
  genres: Genre[];
  studios: MediaPerson[];
  authors: MediaPerson[];
  trailerUrl?: string | null;
  source?: string | null;
  airedFrom?: string | null;
  airedTo?: string | null;
  apiSource: ApiSource;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  hasNextPage: boolean;
  totalPages?: number;
  source: ApiSource;
  fallbackReason?: string;
}

export interface DataResult<T> {
  data: T;
  source: ApiSource;
  fallbackReason?: string;
  updatedAt: number;
}

export interface FilterParams {
  query?: string;
  genreId?: number | null;
  genreName?: string | null;
  year?: number | null;
  minScore?: number | null;
  status?: MediaFilterStatus;
  sort?: MediaSortOption;
  page?: number;
  limit?: number;
}

export interface UserLibraryEntry {
  mediaId: number;
  type: MediaType;
  title: string;
  posterUrl: string;
  bannerUrl?: string;
  score: number | null;
  year: number | null;
  totalUnits: number | null; // episodes for anime, chapters for manga
  genres: Genre[];
  authors?: MediaPerson[];
  isFavorite: boolean;
  listStatus: ListStatus | null;
  progress: number; // watched episodes or read chapters
  userRating: number | null; // 1-10
  updatedAt: number;
}

export interface UserReview {
  id: string;
  mediaId: number;
  type: MediaType;
  mediaTitle: string;
  posterUrl: string;
  rating: number; // 1-10
  title: string;
  body: string;
  createdAt: number;
  updatedAt: number;
}

export interface UserProfile {
  displayName: string;
  bio: string;
  accentColor: string;
  avatarInitials: string;
}

export interface HomeFeedData {
  featured: MediaItem[];
  trendingAnime: MediaItem[];
  popularManga: MediaItem[];
  topRatedAnime: MediaItem[];
  recentlyReleased: MediaItem[];
  recommendations: MediaItem[];
  source: ApiSource;
  fallbackReason?: string;
}
