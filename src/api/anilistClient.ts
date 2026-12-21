import { FilterParams, Genre, MediaItem, MediaType, PaginatedResult } from '../domain/models';
import { genreNameToId, mapAniListMedia } from './mappers';
import { AniListMediaDTO } from './types';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';
const REQUEST_TIMEOUT_MS = 10000;

const MEDIA_FIELDS = `
  id
  idMal
  type
  format
  status
  title { romaji english native }
  description(asHtml: false)
  season
  seasonYear
  startDate { year month day }
  endDate { year month day }
  episodes
  duration
  chapters
  volumes
  averageScore
  popularity
  favourites
  genres
  source
  coverImage { extraLarge large medium }
  bannerImage
  trailer { id site }
  rankings { rank type allTime }
  studios(isMain: true) { nodes { id name } }
  staff(perPage: 6) { edges { role node { id name { full } } } }
`;

interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

async function queryAniList<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(ANILIST_ENDPOINT, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query, variables }),
    });
    if (!res.ok) {
      throw new Error(`AniList HTTP ${res.status}`);
    }
    const json = (await res.json()) as GraphQLResponse<T>;
    if (json.errors?.length && !json.data) {
      throw new Error(json.errors[0].message);
    }
    if (!json.data) {
      throw new Error('Empty response from AniList');
    }
    return json.data;
  } finally {
    clearTimeout(timer);
  }
}

function mapSortToAniList(sort?: FilterParams['sort']): string[] {
  switch (sort) {
    case 'popularity':
      return ['POPULARITY_DESC'];
    case 'favorites':
      return ['FAVOURITES_DESC'];
    case 'newest':
      return ['START_DATE_DESC'];
    case 'title':
      return ['TITLE_ROMAJI'];
    case 'score':
    default:
      return ['SCORE_DESC'];
  }
}

function mapStatusToAniList(status?: FilterParams['status']): string | undefined {
  switch (status) {
    case 'airing':
      return 'RELEASING';
    case 'complete':
      return 'FINISHED';
    case 'upcoming':
      return 'NOT_YET_RELEASED';
    default:
      return undefined;
  }
}

export const anilistClient = {
  async getTopAnime(page = 1, limit = 15, sort: 'TRENDING_DESC' | 'SCORE_DESC' | 'POPULARITY_DESC' = 'SCORE_DESC'): Promise<PaginatedResult<MediaItem>> {
    const query = `
      query ($page: Int, $perPage: Int, $sort: [MediaSort]) {
        Page(page: $page, perPage: $perPage) {
          pageInfo { currentPage lastPage hasNextPage }
          media(type: ANIME, sort: $sort, isAdult: false) {
            ${MEDIA_FIELDS}
          }
        }
      }
    `;
    const data = await queryAniList<{
      Page: {
        pageInfo: { currentPage: number; lastPage: number; hasNextPage: boolean };
        media: AniListMediaDTO[];
      };
    }>(query, { page, perPage: limit, sort: [sort] });

    return {
      items: data.Page.media.map(mapAniListMedia),
      page: data.Page.pageInfo.currentPage,
      hasNextPage: data.Page.pageInfo.hasNextPage,
      totalPages: data.Page.pageInfo.lastPage,
      source: 'anilist',
    };
  },

  async getTopManga(page = 1, limit = 15, sort: 'POPULARITY_DESC' | 'SCORE_DESC' | 'TRENDING_DESC' = 'POPULARITY_DESC'): Promise<PaginatedResult<MediaItem>> {
    const query = `
      query ($page: Int, $perPage: Int, $sort: [MediaSort]) {
        Page(page: $page, perPage: $perPage) {
          pageInfo { currentPage lastPage hasNextPage }
          media(type: MANGA, sort: $sort, isAdult: false) {
            ${MEDIA_FIELDS}
          }
        }
      }
    `;
    const data = await queryAniList<{
      Page: {
        pageInfo: { currentPage: number; lastPage: number; hasNextPage: boolean };
        media: AniListMediaDTO[];
      };
    }>(query, { page, perPage: limit, sort: [sort] });

    return {
      items: data.Page.media.map(mapAniListMedia),
      page: data.Page.pageInfo.currentPage,
      hasNextPage: data.Page.pageInfo.hasNextPage,
      totalPages: data.Page.pageInfo.lastPage,
      source: 'anilist',
    };
  },

  async getSeasonalAnime(page = 1, limit = 15): Promise<PaginatedResult<MediaItem>> {
    const query = `
      query ($page: Int, $perPage: Int) {
        Page(page: $page, perPage: $perPage) {
          pageInfo { currentPage lastPage hasNextPage }
          media(type: ANIME, status: RELEASING, sort: [TRENDING_DESC, POPULARITY_DESC], isAdult: false) {
            ${MEDIA_FIELDS}
          }
        }
      }
    `;
    const data = await queryAniList<{
      Page: {
        pageInfo: { currentPage: number; lastPage: number; hasNextPage: boolean };
        media: AniListMediaDTO[];
      };
    }>(query, { page, perPage: limit });

    return {
      items: data.Page.media.map(mapAniListMedia),
      page: data.Page.pageInfo.currentPage,
      hasNextPage: data.Page.pageInfo.hasNextPage,
      totalPages: data.Page.pageInfo.lastPage,
      source: 'anilist',
    };
  },

  async getRecentlyReleased(limit = 12): Promise<MediaItem[]> {
    const query = `
      query ($perPage: Int) {
        Page(page: 1, perPage: $perPage) {
          media(type: ANIME, status: RELEASING, sort: [UPDATED_AT_DESC, POPULARITY_DESC], isAdult: false) {
            ${MEDIA_FIELDS}
          }
        }
      }
    `;
    const data = await queryAniList<{ Page: { media: AniListMediaDTO[] } }>(query, {
      perPage: limit,
    });
    return data.Page.media.map(mapAniListMedia);
  },

  async searchMedia(type: MediaType, filters: FilterParams): Promise<PaginatedResult<MediaItem>> {
    const query = `
      query (
        $page: Int
        $perPage: Int
        $type: MediaType
        $search: String
        $genre: String
        $year: Int
        $status: MediaStatus
        $averageScore_greater: Int
        $sort: [MediaSort]
      ) {
        Page(page: $page, perPage: $perPage) {
          pageInfo { currentPage lastPage hasNextPage }
          media(
            type: $type
            search: $search
            genre: $genre
            seasonYear: $year
            status: $status
            averageScore_greater: $averageScore_greater
            sort: $sort
            isAdult: false
          ) {
            ${MEDIA_FIELDS}
          }
        }
      }
    `;

    const variables: Record<string, unknown> = {
      page: filters.page ?? 1,
      perPage: filters.limit ?? 20,
      type: type === 'anime' ? 'ANIME' : 'MANGA',
      sort: filters.query?.trim() ? ['SEARCH_MATCH', ...mapSortToAniList(filters.sort)] : mapSortToAniList(filters.sort),
    };
    if (filters.query?.trim()) variables.search = filters.query.trim();
    if (filters.genreName) variables.genre = filters.genreName;
    if (filters.year && type === 'anime') variables.year = filters.year;
    const status = mapStatusToAniList(filters.status);
    if (status) variables.status = status;
    if (filters.minScore && filters.minScore > 0) {
      variables.averageScore_greater = Math.round(filters.minScore * 10) - 1;
    }

    const data = await queryAniList<{
      Page: {
        pageInfo: { currentPage: number; lastPage: number; hasNextPage: boolean };
        media: AniListMediaDTO[];
      };
    }>(query, variables);

    return {
      items: data.Page.media.map(mapAniListMedia),
      page: data.Page.pageInfo.currentPage,
      hasNextPage: data.Page.pageInfo.hasNextPage,
      totalPages: data.Page.pageInfo.lastPage,
      source: 'anilist',
    };
  },

  async getMediaDetails(type: MediaType, id: number, isAniListId = false): Promise<{ item: MediaItem; recommendations: MediaItem[] }> {
    const idArg = isAniListId ? '$id: Int' : '$idMal: Int';
    const filterArg = isAniListId ? 'id: $id' : 'idMal: $idMal';
    const query = `
      query (${idArg}, $type: MediaType) {
        Media(${filterArg}, type: $type) {
          ${MEDIA_FIELDS}
          recommendations(perPage: 10, sort: RATING_DESC) {
            nodes {
              mediaRecommendation {
                ${MEDIA_FIELDS}
              }
            }
          }
        }
      }
    `;

    const vars: Record<string, unknown> = {
      type: type === 'anime' ? 'ANIME' : 'MANGA',
      ...(isAniListId ? { id } : { idMal: id }),
    };

    const data = await queryAniList<{ Media: AniListMediaDTO }>(query, vars);
    const item = mapAniListMedia(data.Media);
    const recs = (data.Media.recommendations?.nodes ?? [])
      .map((n) => n.mediaRecommendation)
      .filter((m): m is AniListMediaDTO => Boolean(m))
      .map(mapAniListMedia);
    return { item, recommendations: recs };
  },

  async getGenres(): Promise<Genre[]> {
    const query = `{ GenreCollection }`;
    const data = await queryAniList<{ GenreCollection: string[] }>(query);
    return data.GenreCollection.filter((g) => g.toLowerCase() !== 'hentai').map((name) => ({
      id: genreNameToId(name),
      name,
    }));
  },
};
