import {
  ApiSource,
  DataResult,
  FilterParams,
  Genre,
  HomeFeedData,
  MediaItem,
  MediaType,
  PaginatedResult,
  UserLibraryEntry,
} from '../domain/models';
import { storageService } from '../storage/storageService';
import { buildTasteProfile, rankRecommendations } from '../utils/recommendations';
import { anilistClient } from './anilistClient';
import { jikanClient, resetJikanCircuitBreaker } from './jikanClient';

const HOME_CACHE_TTL_MS = 20 * 60 * 1000;
const GENRE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const DETAIL_CACHE_TTL_MS = 60 * 60 * 1000;

export type ApiStatusListener = (source: ApiSource, reason?: string) => void;
const listeners = new Set<ApiStatusListener>();

let lastActiveSource: ApiSource = 'jikan';
let lastFallbackReason: string | undefined;

export function subscribeApiStatus(listener: ApiStatusListener): () => void {
  listeners.add(listener);
  listener(lastActiveSource, lastFallbackReason);
  return () => {
    listeners.delete(listener);
  };
}

function notifySource(source: ApiSource, reason?: string) {
  lastActiveSource = source;
  lastFallbackReason = reason;
  listeners.forEach((fn) => fn(source, reason));
}

export function retryJikanPrimary(): void {
  resetJikanCircuitBreaker();
  notifySource('jikan', undefined);
}

/**
 * Loads the complete Home Screen feed using Jikan API v4 as primary source,
 * automatically falling back to live AniList GraphQL if Jikan is unreachable
 * or rate-limited, and finally to cached live data when offline.
 */
export async function fetchHomeFeed(
  userEntries: UserLibraryEntry[],
  forceRefresh = false
): Promise<HomeFeedData> {
  const cacheKey = 'home_feed';
  if (!forceRefresh) {
    const cached = await storageService.getCache<HomeFeedData>(cacheKey, HOME_CACHE_TTL_MS);
    if (cached) {
      const rankedRecs = rankRecommendations(
        [
          ...cached.value.recommendations,
          ...cached.value.topRatedAnime,
          ...cached.value.trendingAnime,
        ],
        userEntries,
        12
      );
      notifySource(cached.source, cached.value.fallbackReason);
      return {
        ...cached.value,
        recommendations: rankedRecs.length ? rankedRecs : cached.value.recommendations,
      };
    }
  }

  // 1) Try Jikan API v4 (Primary)
  try {
    const [trendingRes, topAnimeRes, topMangaRes, seasonalRes] = await Promise.all([
      jikanClient.getTopAnime(1, 12, 'airing'),
      jikanClient.getTopAnime(1, 14),
      jikanClient.getTopManga(1, 14),
      jikanClient.getSeasonalAnime(1, 12),
    ]);

    const feed: HomeFeedData = {
      featured: trendingRes.items.slice(0, 6),
      trendingAnime: trendingRes.items,
      popularManga: topMangaRes.items,
      topRatedAnime: topAnimeRes.items,
      recentlyReleased: seasonalRes.items,
      recommendations: rankRecommendations(
        [...topAnimeRes.items, ...seasonalRes.items, ...trendingRes.items],
        userEntries,
        12
      ),
      source: 'jikan',
    };
    await storageService.setCache(cacheKey, feed, 'jikan');
    notifySource('jikan', undefined);
    return feed;
  } catch (jikanErr) {
    const reason =
      jikanErr instanceof Error ? jikanErr.message : 'Jikan API unavailable';

    // 2) Automatic live fallback: AniList GraphQL (zero hardcoded data)
    try {
      const taste = buildTasteProfile(userEntries);
      const preferredGenre = taste.topGenreNames[0];

      const [trendingRes, topAnimeRes, topMangaRes, recentRes, recRes] = await Promise.all([
        anilistClient.getTopAnime(1, 12, 'TRENDING_DESC'),
        anilistClient.getTopAnime(1, 14, 'SCORE_DESC'),
        anilistClient.getTopManga(1, 14, 'POPULARITY_DESC'),
        anilistClient.getRecentlyReleased(12),
        preferredGenre
          ? anilistClient.searchMedia('anime', {
              genreName: preferredGenre,
              sort: 'score',
              limit: 12,
            })
          : anilistClient.getTopAnime(2, 12, 'POPULARITY_DESC'),
      ]);

      const featuredPool = trendingRes.items.filter((i) => i.bannerUrl);
      const feed: HomeFeedData = {
        featured: (featuredPool.length >= 4 ? featuredPool : trendingRes.items).slice(0, 6),
        trendingAnime: trendingRes.items,
        popularManga: topMangaRes.items,
        topRatedAnime: topAnimeRes.items,
        recentlyReleased: recentRes,
        recommendations: rankRecommendations(
          [...recRes.items, ...topAnimeRes.items, ...trendingRes.items],
          userEntries,
          12
        ),
        source: 'anilist',
        fallbackReason: reason,
      };
      await storageService.setCache(cacheKey, feed, 'anilist');
      notifySource('anilist', reason);
      return feed;
    } catch (fallbackErr) {
      // 3) Offline cache fallback
      const stale = await storageService.getCache<HomeFeedData>(cacheKey);
      if (stale) {
        notifySource('cache', 'Offline cache');
        return { ...stale.value, source: 'cache', fallbackReason: 'Offline cache' };
      }
      throw fallbackErr instanceof Error ? fallbackErr : new Error('Unable to load anime & manga data');
    }
  }
}

export async function fetchGenres(type: MediaType): Promise<DataResult<Genre[]>> {
  const cacheKey = `genres_${type}`;
  const cached = await storageService.getCache<Genre[]>(cacheKey, GENRE_CACHE_TTL_MS);
  if (cached) {
    return { data: cached.value, source: cached.source, updatedAt: cached.timestamp };
  }

  try {
    const genres = await jikanClient.getGenres(type);
    await storageService.setCache(cacheKey, genres, 'jikan');
    notifySource('jikan', undefined);
    return { data: genres, source: 'jikan', updatedAt: Date.now() };
  } catch (jikanErr) {
    const reason = jikanErr instanceof Error ? jikanErr.message : 'Jikan unavailable';
    const genres = await anilistClient.getGenres();
    await storageService.setCache(cacheKey, genres, 'anilist');
    notifySource('anilist', reason);
    return { data: genres, source: 'anilist', fallbackReason: reason, updatedAt: Date.now() };
  }
}

export async function browseMedia(
  type: MediaType,
  filters: FilterParams
): Promise<PaginatedResult<MediaItem>> {
  try {
    const res = await jikanClient.searchMedia(type, filters);
    notifySource('jikan', undefined);
    return res;
  } catch (jikanErr) {
    const reason = jikanErr instanceof Error ? jikanErr.message : 'Jikan unavailable';
    const res = await anilistClient.searchMedia(type, filters);
    notifySource('anilist', reason);
    return { ...res, fallbackReason: reason };
  }
}

export async function fetchMediaDetails(
  type: MediaType,
  id: number,
  anilistId?: number
): Promise<{ item: MediaItem; recommendations: MediaItem[]; source: ApiSource }> {
  const cacheKey = `detail_${type}_${id}`;
  const cached = await storageService.getCache<{
    item: MediaItem;
    recommendations: MediaItem[];
  }>(cacheKey, DETAIL_CACHE_TTL_MS);

  try {
    const [item, recommendations] = await Promise.all([
      jikanClient.getMediaDetails(type, id),
      jikanClient.getRecommendations(type, id, 10).catch(() => []),
    ]);
    await storageService.setCache(cacheKey, { item, recommendations }, 'jikan');
    notifySource('jikan', undefined);
    return { item, recommendations, source: 'jikan' };
  } catch (jikanErr) {
    const reason = jikanErr instanceof Error ? jikanErr.message : 'Jikan unavailable';
    try {
      const targetId = anilistId ?? id;
      const useAniListId = Boolean(anilistId);
      const result = await anilistClient.getMediaDetails(type, targetId, useAniListId);
      await storageService.setCache(cacheKey, result, 'anilist');
      notifySource('anilist', reason);
      return { ...result, source: 'anilist' };
    } catch {
      if (cached) {
        notifySource('cache', 'Offline cache');
        return { ...cached.value, source: 'cache' };
      }
      throw jikanErr;
    }
  }
}
