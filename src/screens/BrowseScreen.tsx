import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CompositeNavigationProp, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { browseMedia, fetchGenres } from '../api/mediaRepository';
import { ApiSourcePill } from '../components/ApiSourcePill';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { FilterSheet } from '../components/FilterSheet';
import { MediaCard } from '../components/MediaCard';
import { GridSkeleton } from '../components/SkeletonLoader';
import { ApiSource, FilterParams, Genre, MediaItem, MediaType } from '../domain/models';
import { RootStackParamList, TabParamList } from '../navigation/types';
import { useLibrary } from '../store/LibraryContext';
import { Colors, Radii, Spacing, Typography } from '../theme/tokens';

interface BrowseScreenProps {
  mediaType: MediaType;
}

type BrowseNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const BrowseScreen: React.FC<BrowseScreenProps> = ({ mediaType }) => {
  const navigation = useNavigation<BrowseNavProp>();
  const route = useRoute<RouteProp<TabParamList, 'Anime' | 'Manga'>>();
  const { width: windowWidth } = useWindowDimensions();
  const { getEntry, recentSearches, addRecentSearch, clearRecentSearches } = useLibrary();

  const numColumns = windowWidth >= 760 ? 4 : windowWidth >= 540 ? 3 : 2;
  const horizontalGap = Spacing.md;
  const cardWidth = Math.floor(
    (windowWidth - Spacing.lg * 2 - horizontalGap * (numColumns - 1)) / numColumns
  );

  const [genres, setGenres] = useState<Genre[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState<FilterParams>({
    sort: route.params?.initialSort ?? 'popularity',
    status: route.params?.initialStatus ?? 'all',
    genreId: null,
    genreName: null,
    year: null,
    minScore: null,
    page: 1,
    limit: 20,
  });
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  const [items, setItems] = useState<MediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [source, setSource] = useState<ApiSource>('jikan');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync route param changes (e.g., tapping "Airing Now" from Home)
  useEffect(() => {
    if (route.params?.initialSort || route.params?.initialStatus) {
      setFilters((prev) => ({
        ...prev,
        sort: route.params?.initialSort ?? prev.sort,
        status: route.params?.initialStatus ?? prev.status,
      }));
    }
  }, [route.params?.initialSort, route.params?.initialStatus]);

  useEffect(() => {
    fetchGenres(mediaType)
      .then((res) => setGenres(res.data))
      .catch(() => undefined);
  }, [mediaType]);

  const executeFetch = useCallback(
    async (activeFilters: FilterParams, nextPage: number, append: boolean) => {
      try {
        setError(null);
        const res = await browseMedia(mediaType, { ...activeFilters, page: nextPage });
        setSource(res.source);
        setPage(res.page);
        setHasNextPage(res.hasNextPage);
        setItems((prev) => {
          if (!append) return res.items;
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...res.items.filter((i) => !seen.has(i.id))];
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : `Failed to load ${mediaType}.`);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [mediaType]
  );

  useEffect(() => {
    setLoading(true);
    void executeFetch(filters, 1, false);
  }, [filters, executeFetch]);

  const handleSearchChange = (text: string) => {
    setSearchInput(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (text.trim().length >= 2) addRecentSearch(text.trim());
      setFilters((prev) => ({ ...prev, query: text.trim() || undefined, page: 1 }));
    }, 450);
  };

  const clearSearch = () => {
    setSearchInput('');
    setFilters((prev) => ({ ...prev, query: undefined, page: 1 }));
  };

  const loadMore = () => {
    if (loading || loadingMore || !hasNextPage) return;
    setLoadingMore(true);
    void executeFetch(filters, page + 1, true);
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.genreId || filters.genreName) count += 1;
    if (filters.year) count += 1;
    if (filters.minScore) count += 1;
    if (filters.status && filters.status !== 'all') count += 1;
    return count;
  }, [filters]);

  const openDetails = (item: MediaItem) => {
    navigation.navigate('Details', {
      id: item.id,
      type: item.type,
      anilistId: item.anilistId,
      initialItem: item,
    });
  };

  const renderHeader = () => (
    <View style={styles.listHeader}>
      {/* Horizontal quick genre chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.genreBar}
      >
        <Pressable
          onPress={() => setFilters((p) => ({ ...p, genreId: null, genreName: null }))}
          style={[
            styles.genreChip,
            !filters.genreId && !filters.genreName && styles.genreChipActive,
          ]}
        >
          <Text
            style={[
              styles.genreChipText,
              !filters.genreId && !filters.genreName && styles.genreChipTextActive,
            ]}
          >
            All
          </Text>
        </Pressable>
        {genres.slice(0, 14).map((g) => {
          const active = filters.genreId === g.id || filters.genreName === g.name;
          return (
            <Pressable
              key={g.id}
              onPress={() =>
                setFilters((p) => ({
                  ...p,
                  genreId: active ? null : g.id,
                  genreName: active ? null : g.name,
                }))
              }
              style={[styles.genreChip, active && styles.genreChipActive]}
            >
              <Text style={[styles.genreChipText, active && styles.genreChipTextActive]}>
                {g.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Active filter summary pills */}
      {activeFilterCount > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.activePillsRow}
        >
          {filters.status && filters.status !== 'all' ? (
            <Pressable
              onPress={() => setFilters((p) => ({ ...p, status: 'all' }))}
              style={styles.activePill}
            >
              <Text style={styles.activePillText}>Status: {filters.status}</Text>
              <Ionicons name="close" size={13} color={Colors.textPrimary} />
            </Pressable>
          ) : null}
          {filters.year ? (
            <Pressable
              onPress={() => setFilters((p) => ({ ...p, year: null }))}
              style={styles.activePill}
            >
              <Text style={styles.activePillText}>{filters.year}</Text>
              <Ionicons name="close" size={13} color={Colors.textPrimary} />
            </Pressable>
          ) : null}
          {filters.minScore ? (
            <Pressable
              onPress={() => setFilters((p) => ({ ...p, minScore: null }))}
              style={styles.activePill}
            >
              <Text style={styles.activePillText}>{filters.minScore}+ ★</Text>
              <Ionicons name="close" size={13} color={Colors.textPrimary} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={() =>
              setFilters((p) => ({
                ...p,
                genreId: null,
                genreName: null,
                year: null,
                minScore: null,
                status: 'all',
              }))
            }
            style={styles.clearAllBtn}
          >
            <Text style={styles.clearAllText}>Clear all</Text>
          </Pressable>
        </ScrollView>
      ) : null}

      {/* Recent searches when focused/empty query */}
      {!searchInput && recentSearches.length > 0 ? (
        <View style={styles.recentWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.genreBar}>
            <Text style={styles.recentLabel}>Recent:</Text>
            {recentSearches.slice(0, 5).map((term) => (
              <Pressable
                key={term}
                onPress={() => {
                  setSearchInput(term);
                  setFilters((p) => ({ ...p, query: term }));
                }}
                style={styles.recentChip}
              >
                <Text style={styles.recentChipText}>{term}</Text>
              </Pressable>
            ))}
            <Pressable onPress={clearRecentSearches} style={{ justifyContent: 'center' }}>
              <Text style={styles.clearRecent}>Clear</Text>
            </Pressable>
          </ScrollView>
        </View>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* Screen Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{mediaType === 'anime' ? 'Explore Anime' : 'Explore Manga'}</Text>
          <Text style={styles.subtitle}>
            {mediaType === 'anime'
              ? 'Discover series, movies & seasonal hits'
              : 'Top manga, light novels & fan favorites'}
          </Text>
        </View>
        <ApiSourcePill source={source} />
      </View>

      {/* Search + Filter Bar */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={Colors.textMuted} />
          <TextInput
            value={searchInput}
            onChangeText={handleSearchChange}
            placeholder={
              mediaType === 'anime' ? 'Search anime titles...' : 'Search manga titles...'
            }
            placeholderTextColor={Colors.textMuted}
            style={styles.searchInput}
            returnKeyType="search"
            onSubmitEditing={() => {
              if (searchInput.trim().length >= 2) addRecentSearch(searchInput.trim());
              setFilters((p) => ({ ...p, query: searchInput.trim() || undefined }));
            }}
          />
          {searchInput.length > 0 ? (
            <Pressable onPress={clearSearch}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={() => setFilterModalOpen(true)}
          style={[styles.filterBtn, activeFilterCount > 0 && styles.filterBtnActive]}
        >
          <Ionicons
            name="options"
            size={20}
            color={activeFilterCount > 0 ? Colors.textPrimary : Colors.primaryBright}
          />
          {activeFilterCount > 0 ? (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {loading && !refreshing ? (
        <ScrollView showsVerticalScrollIndicator={false}>
          {renderHeader()}
          <GridSkeleton count={6} />
        </ScrollView>
      ) : error && items.length === 0 ? (
        <View style={styles.center}>
          <ErrorState
            message={error}
            onRetry={() => {
              setLoading(true);
              void executeFetch(filters, 1, false);
            }}
          />
        </View>
      ) : (
        <FlatList
          key={`grid-${mediaType}-${numColumns}`}
          data={items}
          numColumns={numColumns}
          keyExtractor={(item) => `${item.type}-${item.id}`}
          ListHeaderComponent={renderHeader}
          contentContainerStyle={styles.gridContent}
          columnWrapperStyle={styles.columnWrap}
          showsVerticalScrollIndicator={false}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void executeFetch(filters, 1, false);
              }}
              tintColor={Colors.primaryBright}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="search-outline"
              title="No matching titles"
              subtitle="Try a different keyword or relax your active filters."
              actionLabel="Reset Filters"
              onAction={() => {
                setSearchInput('');
                setFilters({ sort: 'popularity', status: 'all', page: 1, limit: 20 });
              }}
            />
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator color={Colors.primaryBright} />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => {
            const entry = getEntry(item.type, item.id);
            return (
              <MediaCard
                item={item}
                width={cardWidth}
                isFavorite={entry?.isFavorite}
                progress={entry?.progress}
                onPress={() => openDetails(item)}
              />
            );
          }}
        />
      )}

      <FilterSheet
        visible={filterModalOpen}
        type={mediaType}
        genres={genres}
        initialFilters={filters}
        onApply={(next) => setFilters(next)}
        onClose={() => setFilterModalOpen(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    gap: 10,
  },
  title: {
    ...Typography.h1,
    color: Colors.textPrimary,
  },
  subtitle: {
    color: Colors.textMuted,
    fontSize: 12.5,
    marginTop: 2,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 46,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
  },
  searchInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  filterBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderActive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtnActive: {
    backgroundColor: Colors.primaryDark,
  },
  filterBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.accentPink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
  listHeader: {
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  genreBar: {
    gap: 8,
    paddingVertical: 4,
  },
  genreChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  genreChipActive: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryBright,
  },
  genreChipText: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    fontWeight: '600',
  },
  genreChipTextActive: {
    color: Colors.textPrimary,
  },
  activePillsRow: {
    gap: 8,
    alignItems: 'center',
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.borderActive,
  },
  activePillText: {
    color: Colors.textPrimary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  clearAllBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  clearAllText: {
    color: Colors.secondaryBright,
    fontSize: 12,
    fontWeight: '700',
  },
  recentWrap: {
    marginTop: -2,
  },
  recentLabel: {
    color: Colors.textMuted,
    fontSize: 12,
    alignSelf: 'center',
    fontWeight: '600',
  },
  recentChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  recentChipText: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  clearRecent: {
    color: Colors.danger,
    fontSize: 11.5,
    fontWeight: '600',
    paddingHorizontal: 4,
  },
  gridContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 116,
  },
  columnWrap: {
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerLoader: {
    paddingVertical: Spacing.xl,
  },
});
