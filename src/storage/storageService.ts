import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserLibraryEntry, UserProfile, UserReview } from '../domain/models';

const KEYS = {
  LIBRARY: '@kuroverse/library/v1',
  REVIEWS: '@kuroverse/reviews/v1',
  PROFILE: '@kuroverse/profile/v1',
  RECENT_SEARCHES: '@kuroverse/recent_searches/v1',
  CACHE_PREFIX: '@kuroverse/cache/v1/',
};

export interface CacheEnvelope<T> {
  value: T;
  timestamp: number;
  source: 'jikan' | 'anilist';
}

export const DEFAULT_PROFILE: UserProfile = {
  displayName: 'Anime Explorer',
  bio: 'Tracking my favorite anime & manga worlds.',
  accentColor: '#8B5CF6',
  avatarInitials: 'AE',
};

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const storageService = {
  getLibrary(): Promise<Record<string, UserLibraryEntry>> {
    return readJson<Record<string, UserLibraryEntry>>(KEYS.LIBRARY, {});
  },

  saveLibrary(library: Record<string, UserLibraryEntry>): Promise<void> {
    return writeJson(KEYS.LIBRARY, library);
  },

  getReviews(): Promise<UserReview[]> {
    return readJson<UserReview[]>(KEYS.REVIEWS, []);
  },

  saveReviews(reviews: UserReview[]): Promise<void> {
    return writeJson(KEYS.REVIEWS, reviews);
  },

  getProfile(): Promise<UserProfile> {
    return readJson<UserProfile>(KEYS.PROFILE, DEFAULT_PROFILE);
  },

  saveProfile(profile: UserProfile): Promise<void> {
    return writeJson(KEYS.PROFILE, profile);
  },

  getRecentSearches(): Promise<string[]> {
    return readJson<string[]>(KEYS.RECENT_SEARCHES, []);
  },

  saveRecentSearches(searches: string[]): Promise<void> {
    return writeJson(KEYS.RECENT_SEARCHES, searches.slice(0, 10));
  },

  async getCache<T>(cacheKey: string, maxAgeMs?: number): Promise<CacheEnvelope<T> | null> {
    try {
      const raw = await AsyncStorage.getItem(KEYS.CACHE_PREFIX + cacheKey);
      if (!raw) return null;
      const envelope = JSON.parse(raw) as CacheEnvelope<T>;
      if (maxAgeMs && Date.now() - envelope.timestamp > maxAgeMs) {
        return null;
      }
      return envelope;
    } catch {
      return null;
    }
  },

  async setCache<T>(cacheKey: string, value: T, source: 'jikan' | 'anilist'): Promise<void> {
    const envelope: CacheEnvelope<T> = {
      value,
      timestamp: Date.now(),
      source,
    };
    await writeJson(KEYS.CACHE_PREFIX + cacheKey, envelope);
  },

  async clearApiCache(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter((k) => k.startsWith(KEYS.CACHE_PREFIX));
      if (cacheKeys.length > 0) {
        await AsyncStorage.multiRemove(cacheKeys);
      }
    } catch {
      // Ignore cleanup errors
    }
  },
};
