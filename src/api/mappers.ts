import {
  AniListMediaDTO,
  JikanAnimeDTO,
  JikanGenreDTO,
  JikanMangaDTO,
  JikanRecommendationDTO,
} from './types';
import { Genre, MediaItem, MediaType } from '../domain/models';
import { capitalize, formatStatusLabel, stripHtml } from '../utils/formatters';

function dedupeGenres(genres: Genre[]): Genre[] {
  const seen = new Set<string>();
  const out: Genre[] = [];
  for (const g of genres) {
    const key = g.name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(g);
    }
  }
  return out;
}

/** Deterministic positive hash for string genre names when using AniList fallback */
export function genreNameToId(name: string): number {
  let hash = 0;
  const lower = name.toLowerCase();
  for (let i = 0; i < lower.length; i += 1) {
    hash = (hash * 31 + lower.charCodeAt(i)) % 1_000_000;
  }
  return 10000 + hash;
}

export function mapJikanGenre(dto: JikanGenreDTO): Genre {
  return {
    id: dto.mal_id,
    name: dto.name,
  };
}

export function mapJikanAnime(dto: JikanAnimeDTO): MediaItem {
  const poster =
    dto.images?.webp?.large_image_url ||
    dto.images?.jpg?.large_image_url ||
    dto.images?.webp?.image_url ||
    dto.images?.jpg?.image_url ||
    '';

  const banner =
    dto.trailer?.images?.maximum_image_url ||
    dto.trailer?.images?.large_image_url ||
    undefined;

  const year =
    dto.year ??
    (dto.aired?.from ? Number(dto.aired.from.slice(0, 4)) || null : null);

  const combinedGenres: Genre[] = [
    ...(dto.genres ?? []).map((g) => ({ id: g.mal_id, name: g.name })),
    ...(dto.themes ?? []).map((g) => ({ id: g.mal_id, name: g.name })),
  ];

  const trailerUrl =
    dto.trailer?.url ||
    (dto.trailer?.youtube_id
      ? `https://www.youtube.com/watch?v=${dto.trailer.youtube_id}`
      : null);

  return {
    id: dto.mal_id,
    type: 'anime',
    title: dto.title_english || dto.title,
    titleEnglish: dto.title_english || undefined,
    titleJapanese: dto.title_japanese || undefined,
    synopsis: stripHtml(dto.synopsis) || 'No synopsis available yet.',
    posterUrl: poster,
    bannerUrl: banner,
    score: typeof dto.score === 'number' ? dto.score : null,
    scoredBy: dto.scored_by ?? undefined,
    rank: dto.rank ?? null,
    popularity: dto.popularity ?? null,
    members: dto.members ?? null,
    favorites: dto.favorites ?? null,
    year,
    season: dto.season ? capitalize(dto.season) : null,
    status: formatStatusLabel(dto.status),
    format: dto.type || 'TV',
    episodes: dto.episodes ?? null,
    chapters: null,
    volumes: null,
    duration: dto.duration || null,
    rating: dto.rating || null,
    genres: dedupeGenres(combinedGenres),
    studios: (dto.studios ?? []).map((s) => ({ id: s.mal_id, name: s.name })),
    authors: [],
    trailerUrl,
    source: dto.source || null,
    airedFrom: dto.aired?.from ? dto.aired.from.slice(0, 10) : null,
    airedTo: dto.aired?.to ? dto.aired.to.slice(0, 10) : null,
    apiSource: 'jikan',
  };
}

export function mapJikanManga(dto: JikanMangaDTO): MediaItem {
  const poster =
    dto.images?.webp?.large_image_url ||
    dto.images?.jpg?.large_image_url ||
    dto.images?.webp?.image_url ||
    dto.images?.jpg?.image_url ||
    '';

  const year = dto.published?.from
    ? Number(dto.published.from.slice(0, 4)) || null
    : null;

  const combinedGenres: Genre[] = [
    ...(dto.genres ?? []).map((g) => ({ id: g.mal_id, name: g.name })),
    ...(dto.themes ?? []).map((g) => ({ id: g.mal_id, name: g.name })),
  ];

  return {
    id: dto.mal_id,
    type: 'manga',
    title: dto.title_english || dto.title,
    titleEnglish: dto.title_english || undefined,
    titleJapanese: dto.title_japanese || undefined,
    synopsis: stripHtml(dto.synopsis) || 'No synopsis available yet.',
    posterUrl: poster,
    score: typeof dto.score === 'number' ? dto.score : null,
    scoredBy: dto.scored_by ?? undefined,
    rank: dto.rank ?? null,
    popularity: dto.popularity ?? null,
    members: dto.members ?? null,
    favorites: dto.favorites ?? null,
    year,
    season: null,
    status: formatStatusLabel(dto.status),
    format: dto.type || 'Manga',
    episodes: null,
    chapters: dto.chapters ?? null,
    volumes: dto.volumes ?? null,
    duration: null,
    rating: null,
    genres: dedupeGenres(combinedGenres),
    studios: [],
    authors: (dto.authors ?? []).map((a) => ({ id: a.mal_id, name: a.name })),
    trailerUrl: null,
    source: null,
    airedFrom: dto.published?.from ? dto.published.from.slice(0, 10) : null,
    airedTo: dto.published?.to ? dto.published.to.slice(0, 10) : null,
    apiSource: 'jikan',
  };
}

export function mapJikanRecommendation(
  dto: JikanRecommendationDTO,
  type: MediaType
): MediaItem {
  const poster =
    dto.entry.images?.webp?.large_image_url ||
    dto.entry.images?.jpg?.large_image_url ||
    dto.entry.images?.webp?.image_url ||
    dto.entry.images?.jpg?.image_url ||
    '';

  return {
    id: dto.entry.mal_id,
    type,
    title: dto.entry.title,
    synopsis: '',
    posterUrl: poster,
    score: null,
    year: null,
    status: '',
    episodes: null,
    chapters: null,
    volumes: null,
    genres: [],
    studios: [],
    authors: [],
    apiSource: 'jikan',
  };
}

export function mapAniListMedia(dto: AniListMediaDTO): MediaItem {
  const type: MediaType = dto.type === 'MANGA' ? 'manga' : 'anime';
  const title =
    dto.title.english || dto.title.romaji || dto.title.native || 'Untitled';
  const poster =
    dto.coverImage?.extraLarge ||
    dto.coverImage?.large ||
    dto.coverImage?.medium ||
    '';

  const ratedRank = dto.rankings?.find(
    (r) => r.type === 'RATED' && r.allTime
  )?.rank;
  const popRank = dto.rankings?.find(
    (r) => r.type === 'POPULAR' && r.allTime
  )?.rank;

  const year = dto.seasonYear ?? dto.startDate?.year ?? null;

  const formatDate = (d?: { year?: number | null; month?: number | null; day?: number | null } | null) => {
    if (!d?.year) return null;
    const mm = String(d.month ?? 1).padStart(2, '0');
    const dd = String(d.day ?? 1).padStart(2, '0');
    return `${d.year}-${mm}-${dd}`;
  };

  const trailerUrl =
    dto.trailer?.site === 'youtube' && dto.trailer.id
      ? `https://www.youtube.com/watch?v=${dto.trailer.id}`
      : null;

  const authors =
    type === 'manga'
      ? (dto.staff?.edges ?? [])
          .filter((e) => e.node?.name?.full)
          .slice(0, 4)
          .map((e) => ({
            id: e.node!.id,
            name: e.node!.name!.full!,
            role: e.role,
          }))
      : [];

  return {
    id: dto.idMal ?? dto.id,
    anilistId: dto.id,
    type,
    title,
    titleEnglish: dto.title.english || undefined,
    titleJapanese: dto.title.native || undefined,
    synopsis: stripHtml(dto.description) || 'No synopsis available yet.',
    posterUrl: poster,
    bannerUrl: dto.bannerImage || undefined,
    score:
      typeof dto.averageScore === 'number'
        ? Number((dto.averageScore / 10).toFixed(1))
        : null,
    rank: ratedRank ?? null,
    popularity: popRank ?? null,
    members: dto.popularity ?? null,
    favorites: dto.favourites ?? null,
    year,
    season: dto.season ? capitalize(dto.season) : null,
    status: formatStatusLabel(dto.status),
    format: dto.format ? dto.format.replace(/_/g, ' ') : type === 'anime' ? 'TV' : 'Manga',
    episodes: dto.episodes ?? null,
    chapters: dto.chapters ?? null,
    volumes: dto.volumes ?? null,
    duration: dto.duration ? `${dto.duration} min per ep` : null,
    rating: null,
    genres: (dto.genres ?? []).map((name) => ({
      id: genreNameToId(name),
      name,
    })),
    studios: (dto.studios?.nodes ?? []).map((s) => ({ id: s.id, name: s.name })),
    authors,
    trailerUrl,
    source: dto.source ? dto.source.replace(/_/g, ' ') : null,
    airedFrom: formatDate(dto.startDate),
    airedTo: formatDate(dto.endDate),
    apiSource: 'anilist',
  };
}
