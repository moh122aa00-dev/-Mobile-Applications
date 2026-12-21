import { MediaItem, MediaType } from '../domain/models';

export type TabParamList = {
  Home: undefined;
  Anime: { initialSort?: 'score' | 'popularity' | 'newest'; initialStatus?: 'all' | 'airing' } | undefined;
  Manga: { initialSort?: 'score' | 'popularity' | 'newest'; initialStatus?: 'all' | 'airing' } | undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  Details: {
    id: number;
    type: MediaType;
    anilistId?: number;
    initialItem?: MediaItem;
  };
};
