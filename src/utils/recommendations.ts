import { Genre, MediaItem, UserLibraryEntry } from '../domain/models';

export interface TasteProfile {
  topGenreNames: string[];
  topGenreIds: number[];
  preferredType: 'anime' | 'manga' | 'balanced';
}

/**
 * Computes the user's top preferred genres based on favorites, user ratings, and progress.
 */
export function buildTasteProfile(entries: UserLibraryEntry[]): TasteProfile {
  const genreWeights = new Map<string, { id: number; name: string; weight: number }>();
  let animeWeight = 0;
  let mangaWeight = 0;

  for (const entry of entries) {
    let weight = 1;
    if (entry.isFavorite) weight += 3;
    if (entry.userRating && entry.userRating >= 8) weight += 2.5;
    else if (entry.userRating && entry.userRating >= 6) weight += 1;
    if (entry.listStatus === 'completed') weight += 2;
    else if (entry.listStatus === 'watching' || entry.listStatus === 'reading') weight += 1.5;

    if (entry.type === 'anime') animeWeight += weight;
    else mangaWeight += weight;

    for (const genre of entry.genres || []) {
      const key = genre.name.toLowerCase();
      const existing = genreWeights.get(key);
      if (existing) {
        existing.weight += weight;
      } else {
        genreWeights.set(key, { id: genre.id, name: genre.name, weight });
      }
    }
  }

  const sorted = Array.from(genreWeights.values()).sort((a, b) => b.weight - a.weight);
  const preferredType =
    animeWeight === mangaWeight
      ? 'balanced'
      : animeWeight > mangaWeight * 1.4
      ? 'anime'
      : mangaWeight > animeWeight * 1.4
      ? 'manga'
      : 'balanced';

  return {
    topGenreNames: sorted.slice(0, 3).map((g) => g.name),
    topGenreIds: sorted.slice(0, 3).map((g) => g.id),
    preferredType,
  };
}

/**
 * Re-ranks real API candidate items to surface the most relevant recommendations
 * that the user has not already added to their library.
 */
export function rankRecommendations(
  candidates: MediaItem[],
  entries: UserLibraryEntry[],
  limit = 12
): MediaItem[] {
  const existingIds = new Set(entries.map((e) => `${e.type}:${e.mediaId}`));
  const taste = buildTasteProfile(entries);
  const preferredSet = new Set(taste.topGenreNames.map((g) => g.toLowerCase()));

  const deduped = new Map<string, MediaItem>();
  for (const item of candidates) {
    const key = `${item.type}:${item.id}`;
    if (!existingIds.has(key) && !deduped.has(key)) {
      deduped.set(key, item);
    }
  }

  const scored = Array.from(deduped.values()).map((item) => {
    const baseScore = item.score ?? 6.5;
    let genreMatch = 0;
    for (const g of item.genres) {
      if (preferredSet.has(g.name.toLowerCase())) genreMatch += 1.4;
    }
    const popularityBonus = item.popularity ? Math.max(0, 1.5 - item.popularity / 500) : 0;
    return {
      item,
      rankScore: baseScore + genreMatch + popularityBonus,
    };
  });

  scored.sort((a, b) => b.rankScore - a.rankScore);
  return scored.slice(0, limit).map((s) => s.item);
}

export function findMatchingGenreName(genres: Genre[], queryName: string): Genre | undefined {
  const lower = queryName.toLowerCase();
  return genres.find((g) => g.name.toLowerCase() === lower);
}
