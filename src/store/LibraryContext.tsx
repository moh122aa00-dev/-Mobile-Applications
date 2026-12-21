import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ListStatus,
  MediaItem,
  MediaType,
  UserLibraryEntry,
  UserProfile,
  UserReview,
} from '../domain/models';
import { DEFAULT_PROFILE, storageService } from '../storage/storageService';

export function makeEntryKey(type: MediaType, mediaId: number): string {
  return `${type}:${mediaId}`;
}

interface LibraryStats {
  totalAnime: number;
  totalManga: number;
  favoriteCount: number;
  watchedEpisodes: number;
  completedChapters: number;
  reviewCount: number;
  averageRating: number | null;
}

interface LibraryContextValue {
  hydrated: boolean;
  library: Record<string, UserLibraryEntry>;
  entries: UserLibraryEntry[];
  reviews: UserReview[];
  profile: UserProfile;
  recentSearches: string[];
  stats: LibraryStats;
  getEntry: (type: MediaType, mediaId: number) => UserLibraryEntry | undefined;
  toggleFavorite: (item: MediaItem) => void;
  setListStatus: (item: MediaItem, status: ListStatus | null) => void;
  setProgress: (item: MediaItem, progress: number) => void;
  incrementProgress: (type: MediaType, mediaId: number, delta?: number) => void;
  setUserRating: (item: MediaItem, rating: number | null) => void;
  saveReview: (params: {
    item: MediaItem;
    rating: number;
    title: string;
    body: string;
  }) => void;
  deleteReview: (reviewId: string) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  addRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;
  removeEntry: (type: MediaType, mediaId: number) => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

function entryFromMedia(item: MediaItem, existing?: UserLibraryEntry): UserLibraryEntry {
  const totalUnits = item.type === 'anime' ? item.episodes : item.chapters;
  return {
    mediaId: item.id,
    type: item.type,
    title: item.title,
    posterUrl: item.posterUrl,
    bannerUrl: item.bannerUrl,
    score: item.score,
    year: item.year,
    totalUnits,
    genres: item.genres.length > 0 ? item.genres : existing?.genres ?? [],
    authors: item.authors.length > 0 ? item.authors : existing?.authors,
    isFavorite: existing?.isFavorite ?? false,
    listStatus: existing?.listStatus ?? null,
    progress: existing?.progress ?? 0,
    userRating: existing?.userRating ?? null,
    updatedAt: Date.now(),
  };
}

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hydrated, setHydrated] = useState(false);
  const [library, setLibrary] = useState<Record<string, UserLibraryEntry>>({});
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [lib, revs, prof, searches] = await Promise.all([
        storageService.getLibrary(),
        storageService.getReviews(),
        storageService.getProfile(),
        storageService.getRecentSearches(),
      ]);
      if (!active) return;
      setLibrary(lib);
      setReviews(revs);
      setProfile(prof);
      setRecentSearches(searches);
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const persistLibrary = useCallback((updater: (prev: Record<string, UserLibraryEntry>) => Record<string, UserLibraryEntry>) => {
    setLibrary((prev) => {
      const next = updater(prev);
      void storageService.saveLibrary(next);
      return next;
    });
  }, []);

  const toggleFavorite = useCallback(
    (item: MediaItem) => {
      persistLibrary((prev) => {
        const key = makeEntryKey(item.type, item.id);
        const existing = prev[key];
        const nextFav = !(existing?.isFavorite ?? false);
        const updated = {
          ...entryFromMedia(item, existing),
          isFavorite: nextFav,
        };
        if (!updated.isFavorite && !updated.listStatus && updated.progress === 0 && !updated.userRating) {
          const copy = { ...prev };
          delete copy[key];
          return copy;
        }
        return { ...prev, [key]: updated };
      });
    },
    [persistLibrary]
  );

  const setListStatus = useCallback(
    (item: MediaItem, status: ListStatus | null) => {
      persistLibrary((prev) => {
        const key = makeEntryKey(item.type, item.id);
        const existing = prev[key];
        const base = entryFromMedia(item, existing);
        const total = base.totalUnits;
        let nextProgress = base.progress;
        if (status === 'completed' && total && total > 0) {
          nextProgress = total;
        }
        const updated: UserLibraryEntry = {
          ...base,
          listStatus: status,
          progress: nextProgress,
        };
        if (!updated.isFavorite && !updated.listStatus && updated.progress === 0 && !updated.userRating) {
          const copy = { ...prev };
          delete copy[key];
          return copy;
        }
        return { ...prev, [key]: updated };
      });
    },
    [persistLibrary]
  );

  const setProgress = useCallback(
    (item: MediaItem, progress: number) => {
      const clamped = Math.max(0, Math.floor(progress));
      persistLibrary((prev) => {
        const key = makeEntryKey(item.type, item.id);
        const existing = prev[key];
        const base = entryFromMedia(item, existing);
        const maxUnits = base.totalUnits;
        const safeProgress = maxUnits && maxUnits > 0 ? Math.min(clamped, maxUnits) : clamped;
        let nextStatus = base.listStatus;
        if (maxUnits && maxUnits > 0 && safeProgress >= maxUnits) {
          nextStatus = 'completed';
        } else if (safeProgress > 0 && (!nextStatus || nextStatus === 'plan')) {
          nextStatus = item.type === 'anime' ? 'watching' : 'reading';
        }
        return {
          ...prev,
          [key]: {
            ...base,
            progress: safeProgress,
            listStatus: nextStatus,
          },
        };
      });
    },
    [persistLibrary]
  );

  const incrementProgress = useCallback(
    (type: MediaType, mediaId: number, delta = 1) => {
      persistLibrary((prev) => {
        const key = makeEntryKey(type, mediaId);
        const existing = prev[key];
        if (!existing) return prev;
        const maxUnits = existing.totalUnits;
        const nextVal = Math.max(0, existing.progress + delta);
        const safeVal = maxUnits && maxUnits > 0 ? Math.min(nextVal, maxUnits) : nextVal;
        let nextStatus = existing.listStatus;
        if (maxUnits && maxUnits > 0 && safeVal >= maxUnits) {
          nextStatus = 'completed';
        } else if (safeVal > 0 && (!nextStatus || nextStatus === 'plan')) {
          nextStatus = type === 'anime' ? 'watching' : 'reading';
        }
        return {
          ...prev,
          [key]: {
            ...existing,
            progress: safeVal,
            listStatus: nextStatus,
            updatedAt: Date.now(),
          },
        };
      });
    },
    [persistLibrary]
  );

  const setUserRating = useCallback(
    (item: MediaItem, rating: number | null) => {
      persistLibrary((prev) => {
        const key = makeEntryKey(item.type, item.id);
        const existing = prev[key];
        const updated: UserLibraryEntry = {
          ...entryFromMedia(item, existing),
          userRating: rating,
        };
        if (!updated.isFavorite && !updated.listStatus && updated.progress === 0 && !updated.userRating) {
          const copy = { ...prev };
          delete copy[key];
          return copy;
        }
        return { ...prev, [key]: updated };
      });
    },
    [persistLibrary]
  );

  const removeEntry = useCallback(
    (type: MediaType, mediaId: number) => {
      persistLibrary((prev) => {
        const key = makeEntryKey(type, mediaId);
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    },
    [persistLibrary]
  );

  const saveReview = useCallback(
    ({ item, rating, title, body }: { item: MediaItem; rating: number; title: string; body: string }) => {
      setUserRating(item, rating);
      setReviews((prev) => {
        const existingIdx = prev.findIndex((r) => r.mediaId === item.id && r.type === item.type);
        const now = Date.now();
        let next: UserReview[];
        if (existingIdx >= 0) {
          next = [...prev];
          next[existingIdx] = {
            ...next[existingIdx],
            rating,
            title: title.trim() || `${item.title} Review`,
            body: body.trim(),
            updatedAt: now,
          };
        } else {
          const created: UserReview = {
            id: `${item.type}-${item.id}-${now}`,
            mediaId: item.id,
            type: item.type,
            mediaTitle: item.title,
            posterUrl: item.posterUrl,
            rating,
            title: title.trim() || `${item.title} Review`,
            body: body.trim(),
            createdAt: now,
            updatedAt: now,
          };
          next = [created, ...prev];
        }
        void storageService.saveReviews(next);
        return next;
      });
    },
    [setUserRating]
  );

  const deleteReview = useCallback((reviewId: string) => {
    setReviews((prev) => {
      const next = prev.filter((r) => r.id !== reviewId);
      void storageService.saveReviews(next);
      return next;
    });
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfile((prev) => {
      const merged = { ...prev, ...patch };
      if (patch.displayName) {
        const parts = patch.displayName.trim().split(/\s+/);
        merged.avatarInitials = parts
          .slice(0, 2)
          .map((p) => p[0]?.toUpperCase() ?? '')
          .join('') || 'KU';
      }
      void storageService.saveProfile(merged);
      return merged;
    });
  }, []);

  const addRecentSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
      void storageService.saveRecentSearches(next);
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    void storageService.saveRecentSearches([]);
  }, []);

  const entries = useMemo(
    () => Object.values(library).sort((a, b) => b.updatedAt - a.updatedAt),
    [library]
  );

  const stats = useMemo<LibraryStats>(() => {
    let totalAnime = 0;
    let totalManga = 0;
    let favoriteCount = 0;
    let watchedEpisodes = 0;
    let completedChapters = 0;
    const ratings: number[] = [];

    for (const e of entries) {
      if (e.isFavorite) favoriteCount += 1;
      if (e.type === 'anime') {
        if (e.listStatus) totalAnime += 1;
        watchedEpisodes += e.progress;
      } else {
        if (e.listStatus) totalManga += 1;
        completedChapters += e.progress;
      }
      if (e.userRating && e.userRating > 0) ratings.push(e.userRating);
    }

    const averageRating =
      ratings.length > 0
        ? Number((ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(1))
        : null;

    return {
      totalAnime,
      totalManga,
      favoriteCount,
      watchedEpisodes,
      completedChapters,
      reviewCount: reviews.length,
      averageRating,
    };
  }, [entries, reviews]);

  const getEntry = useCallback(
    (type: MediaType, mediaId: number) => library[makeEntryKey(type, mediaId)],
    [library]
  );

  const value = useMemo<LibraryContextValue>(
    () => ({
      hydrated,
      library,
      entries,
      reviews,
      profile,
      recentSearches,
      stats,
      getEntry,
      toggleFavorite,
      setListStatus,
      setProgress,
      incrementProgress,
      setUserRating,
      saveReview,
      deleteReview,
      updateProfile,
      addRecentSearch,
      clearRecentSearches,
      removeEntry,
    }),
    [
      hydrated,
      library,
      entries,
      reviews,
      profile,
      recentSearches,
      stats,
      getEntry,
      toggleFavorite,
      setListStatus,
      setProgress,
      incrementProgress,
      setUserRating,
      saveReview,
      deleteReview,
      updateProfile,
      addRecentSearch,
      clearRecentSearches,
      removeEntry,
    ]
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
};

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used within LibraryProvider');
  return ctx;
}
