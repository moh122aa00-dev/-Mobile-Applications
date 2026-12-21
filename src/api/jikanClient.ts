import { FilterParams, Genre, MediaItem, MediaType, PaginatedResult } from '../domain/models';
import {
  mapJikanAnime,
  mapJikanGenre,
  mapJikanManga,
  mapJikanRecommendation,
} from './mappers';
import {
  JikanAnimeDTO,
  JikanDetailResponse,
  JikanGenreDTO,
  JikanListResponse,
  JikanMangaDTO,
  JikanRecommendationDTO,
} from './types';

export const JIKAN_BASE_URL = 'https://api.jikan.moe/v4';

const REQUEST_TIMEOUT_MS = 5500;
const MIN_REQUEST_INTERVAL_MS = 380;

let lastRequestTime = 0;
let queueChain: Promise<void> = Promise.resolve();

/** Track consecutive network failures to avoid hanging every screen on blocked networks */
let unreachableUntil = 0;

export function resetJikanCircuitBreaker(): void {
  unreachableUntil = 0;
}

export function isJikanTemporarilySkipped(): boolean {
  return Date.now() < unreachableUntil;
}

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
  } finally {
    clearTimeout(timer);
  }
}

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const next = queueChain.then(async () => {
    const elapsed = Date.now() - lastRequestTime;
    if (elapsed < MIN_REQUEST_INTERVAL_MS) {
      await new Promise((res) => setTimeout(res, MIN_REQUEST_INTERVAL_MS - elapsed));
    }
    lastRequestTime = Date.now();
    return task();
  });
  queueChain = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function jikanGet<T>(path: string, params?: Record<string, string | number | undefined | null>): Promise<T> {
  if (isJikanTemporarilySkipped()) {
    throw new Error('Jikan API temporarily unreachable on this network');
  }

  const queryParts: string[] = [];
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        queryParts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
      }
    }
  }
  const url = `${JIKAN_BASE_URL}${path}${queryParts.length ? `?${queryParts.join('&')}` : ''}`;

  return enqueue(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const res = await fetchWithTimeout(url, REQUEST_TIMEOUT_MS);
        if (res.status === 429 && attempt === 0) {
          await new Promise((r) => setTimeout(r, 950));
          continue;
        }
        if (!res.ok) {
          throw new Error(`Jikan HTTP ${res.status}`);
        }
        unreachableUntil = 0;
        return (await res.json()) as T;
      } catch (err) {
        lastError = err;
        // Network timeout / abort / DNS failure: trip short circuit breaker (60s)
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('abort') ||
          msg.includes('Network') ||
          msg.includes('Failed to fetch') ||
          msg.includes('timeout')
        ) {
          unreachableUntil = Date.now() + 60_000;
          break;
        }
      }
    }
    throw lastError instanceof Error ? lastError : new Error('Jikan request failed');
  });
}

function mapSortToJikan(sort?: FilterParams['sort']): { order_by?: string; sort?: string } {
  switch (sort) {
    case 'popularity':
      return { order_by: 'popularity', sort: 'asc' };
    case 'favorites':
      return { order_by: 'favorites', sort: 'desc' };
    case 'newest':
      return { order_by: 'start_date', sort: 'desc' };
    case 'title':
      return { order_by: 'title', sort: 'asc' };
    case 'score':
    default:
      return { order_by: 'score', sort: 'desc' };
  }
}

export const jikanClient = {
  async getTopAnime(page = 1, limit = 15, filter?: 'airing' | 'upcoming' | 'bypopularity' | 'favorite'): Promise<PaginatedResult<MediaItem>> {
    const res = await jikanGet<JikanListResponse<JikanAnimeDTO>>('/top/anime', {
      page,
      limit,
      filter,
      sfw: 'true',
    });
    return {
      items: res.data.map(mapJikanAnime),
      page: res.pagination?.current_page ?? page,
      hasNextPage: res.pagination?.has_next_page ?? false,
      totalPages: res.pagination?.last_visible_page,
      source: 'jikan',
    };
  },

  async getTopManga(page = 1, limit = 15, filter?: 'publishing' | 'upcoming' | 'bypopularity' | 'favorite'): Promise<PaginatedResult<MediaItem>> {
    const res = await jikanGet<JikanListResponse<JikanMangaDTO>>('/top/manga', {
      page,
      limit,
      filter,
    });
    return {
      items: res.data.map(mapJikanManga),
      page: res.pagination?.current_page ?? page,
      hasNextPage: res.pagination?.has_next_page ?? false,
      totalPages: res.pagination?.last_visible_page,
      source: 'jikan',
    };
  },

  async getSeasonalAnime(page = 1, limit = 15): Promise<PaginatedResult<MediaItem>> {
    const res = await jikanGet<JikanListResponse<JikanAnimeDTO>>('/seasons/now', {
      page,
      limit,
      sfw: 'true',
    });
    return {
      items: res.data.map(mapJikanAnime),
      page: res.pagination?.current_page ?? page,
      hasNextPage: res.pagination?.has_next_page ?? false,
      totalPages: res.pagination?.last_visible_page,
      source: 'jikan',
    };
  },

  async searchMedia(type: MediaType, filters: FilterParams): Promise<PaginatedResult<MediaItem>> {
    const { order_by, sort } = mapSortToJikan(filters.sort);
    const statusParam =
      filters.status && filters.status !== 'all'
        ? type === 'manga' && filters.status === 'airing'
          ? 'publishing'
          : filters.status
        : undefined;

    const params: Record<string, string | number | undefined | null> = {
      q: filters.query?.trim() || undefined,
      genres: filters.genreId && filters.genreId < 10000 ? filters.genreId : undefined,
      min_score: filters.minScore ?? undefined,
      status: statusParam,
      start_date: filters.year ? `${filters.year}-01-01` : undefined,
      end_date: filters.year ? `${filters.year}-12-31` : undefined,
      order_by,
      sort,
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
      sfw: type === 'anime' ? 'true' : undefined,
    };

    if (type === 'anime') {
      const res = await jikanGet<JikanListResponse<JikanAnimeDTO>>('/anime', params);
      return {
        items: res.data.map(mapJikanAnime),
        page: res.pagination?.current_page ?? (filters.page ?? 1),
        hasNextPage: res.pagination?.has_next_page ?? false,
        totalPages: res.pagination?.last_visible_page,
        source: 'jikan',
      };
    }

    const res = await jikanGet<JikanListResponse<JikanMangaDTO>>('/manga', params);
    return {
      items: res.data.map(mapJikanManga),
      page: res.pagination?.current_page ?? (filters.page ?? 1),
      hasNextPage: res.pagination?.has_next_page ?? false,
      totalPages: res.pagination?.last_visible_page,
      source: 'jikan',
    };
  },

  async getMediaDetails(type: MediaType, id: number): Promise<MediaItem> {
    if (type === 'anime') {
      const res = await jikanGet<JikanDetailResponse<JikanAnimeDTO>>(`/anime/${id}/full`);
      return mapJikanAnime(res.data);
    }
    const res = await jikanGet<JikanDetailResponse<JikanMangaDTO>>(`/manga/${id}/full`);
    return mapJikanManga(res.data);
  },

  async getRecommendations(type: MediaType, id: number, limit = 10): Promise<MediaItem[]> {
    const res = await jikanGet<JikanListResponse<JikanRecommendationDTO>>(
      `/${type}/${id}/recommendations`
    );
    return res.data.slice(0, limit).map((d) => mapJikanRecommendation(d, type));
  },

  async getGenres(type: MediaType): Promise<Genre[]> {
    const res = await jikanGet<JikanListResponse<JikanGenreDTO>>(`/genres/${type}`);
    return res.data.map(mapJikanGenre);
  },
};
