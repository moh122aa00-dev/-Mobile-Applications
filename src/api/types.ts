// Raw DTO types for Jikan API v4 (https://api.jikan.moe/v4/)

export interface JikanImageSet {
  image_url?: string | null;
  small_image_url?: string | null;
  large_image_url?: string | null;
}

export interface JikanNamedEntity {
  mal_id: number;
  type?: string;
  name: string;
  url?: string;
}

export interface JikanPagination {
  last_visible_page: number;
  has_next_page: boolean;
  current_page: number;
}

export interface JikanListResponse<T> {
  pagination?: JikanPagination;
  data: T[];
}

export interface JikanDetailResponse<T> {
  data: T;
}

export interface JikanAnimeDTO {
  mal_id: number;
  url?: string;
  images?: {
    jpg?: JikanImageSet;
    webp?: JikanImageSet;
  };
  trailer?: {
    url?: string | null;
    youtube_id?: string | null;
    images?: {
      maximum_image_url?: string | null;
      large_image_url?: string | null;
    };
  };
  title: string;
  title_english?: string | null;
  title_japanese?: string | null;
  type?: string | null;
  source?: string | null;
  episodes?: number | null;
  status?: string | null;
  aired?: {
    from?: string | null;
    to?: string | null;
    string?: string | null;
  };
  duration?: string | null;
  rating?: string | null;
  score?: number | null;
  scored_by?: number | null;
  rank?: number | null;
  popularity?: number | null;
  members?: number | null;
  favorites?: number | null;
  synopsis?: string | null;
  season?: string | null;
  year?: number | null;
  studios?: JikanNamedEntity[];
  genres?: JikanNamedEntity[];
  themes?: JikanNamedEntity[];
  demographics?: JikanNamedEntity[];
}

export interface JikanMangaDTO {
  mal_id: number;
  url?: string;
  images?: {
    jpg?: JikanImageSet;
    webp?: JikanImageSet;
  };
  title: string;
  title_english?: string | null;
  title_japanese?: string | null;
  type?: string | null;
  chapters?: number | null;
  volumes?: number | null;
  status?: string | null;
  published?: {
    from?: string | null;
    to?: string | null;
    string?: string | null;
  };
  score?: number | null;
  scored_by?: number | null;
  rank?: number | null;
  popularity?: number | null;
  members?: number | null;
  favorites?: number | null;
  synopsis?: string | null;
  authors?: JikanNamedEntity[];
  genres?: JikanNamedEntity[];
  themes?: JikanNamedEntity[];
  demographics?: JikanNamedEntity[];
}

export interface JikanGenreDTO {
  mal_id: number;
  name: string;
  url?: string;
  count?: number;
}

export interface JikanRecommendationDTO {
  entry: {
    mal_id: number;
    url?: string;
    title: string;
    images?: {
      jpg?: JikanImageSet;
      webp?: JikanImageSet;
    };
  };
  votes?: number;
}

// Raw DTO types for AniList GraphQL fallback (https://graphql.anilist.co)

export interface AniListMediaDTO {
  id: number;
  idMal?: number | null;
  type: 'ANIME' | 'MANGA';
  format?: string | null;
  status?: string | null;
  title: {
    romaji?: string | null;
    english?: string | null;
    native?: string | null;
  };
  description?: string | null;
  season?: string | null;
  seasonYear?: number | null;
  startDate?: {
    year?: number | null;
    month?: number | null;
    day?: number | null;
  } | null;
  endDate?: {
    year?: number | null;
    month?: number | null;
    day?: number | null;
  } | null;
  episodes?: number | null;
  duration?: number | null;
  chapters?: number | null;
  volumes?: number | null;
  averageScore?: number | null;
  popularity?: number | null;
  favourites?: number | null;
  genres?: string[];
  source?: string | null;
  coverImage?: {
    extraLarge?: string | null;
    large?: string | null;
    medium?: string | null;
  } | null;
  bannerImage?: string | null;
  trailer?: {
    id?: string | null;
    site?: string | null;
  } | null;
  rankings?: Array<{
    rank: number;
    type: string;
    allTime?: boolean;
  }>;
  studios?: {
    nodes?: Array<{ id: number; name: string }>;
  };
  staff?: {
    edges?: Array<{
      role?: string;
      node?: { id: number; name?: { full?: string } };
    }>;
  };
  recommendations?: {
    nodes?: Array<{
      mediaRecommendation?: AniListMediaDTO | null;
    }>;
  };
}
