import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp } from '@react-navigation/native';
import { fetchHomeFeed } from '../api/mediaRepository';
import { ApiSourcePill } from '../components/ApiSourcePill';
import { ErrorState } from '../components/ErrorState';
import { HeroCarousel } from '../components/HeroCarousel';
import { LandscapeCard } from '../components/LandscapeCard';
import { MediaCard } from '../components/MediaCard';
import { SectionHeader } from '../components/SectionHeader';
import { HomeSkeleton } from '../components/SkeletonLoader';
import { HomeFeedData, MediaItem } from '../domain/models';
import { RootStackParamList, TabParamList } from '../navigation/types';
import { useLibrary } from '../store/LibraryContext';
import { Colors, Gradients, Radii, Spacing } from '../theme/tokens';
import { buildTasteProfile } from '../utils/recommendations';

type HomeNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavProp>();
  const { entries, getEntry, toggleFavorite } = useLibrary();

  const [feed, setFeed] = useState<HomeFeedData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = useCallback(
    async (force = false) => {
      try {
        setError(null);
        const data = await fetchHomeFeed(entries, force);
        setFeed(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not fetch live anime & manga feed.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [entries]
  );

  useEffect(() => {
    void loadFeed(false);
    // Initial feed load on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    void loadFeed(true);
  };

  const openDetails = (item: MediaItem) => {
    navigation.navigate('Details', {
      id: item.id,
      type: item.type,
      anilistId: item.anilistId,
      initialItem: item,
    });
  };

  const taste = buildTasteProfile(entries);
  const recSubtitle =
    taste.topGenreNames.length > 0
      ? `Based on your love for ${taste.topGenreNames.slice(0, 2).join(' & ')}`
      : 'Curated from live top-rated picks';

  return (
    <View style={styles.screen}>
      {/* Floating top brand bar */}
      <SafeAreaView edges={['top']} style={styles.topSafe}>
        <View style={styles.headerBar}>
          <View style={styles.brandRow}>
            <LinearGradient colors={Gradients.purpleBlue} style={styles.logoMark}>
              <Ionicons name="planet" size={18} color={Colors.textPrimary} />
            </LinearGradient>
            <View>
              <Text style={styles.brandName}>KuroVerse</Text>
              <Text style={styles.brandTag}>Anime & Manga</Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            {feed ? <ApiSourcePill source={feed.source} /> : null}
            <Pressable
              onPress={() => navigation.navigate('Anime', { initialSort: 'popularity' })}
              style={styles.searchIconBtn}
            >
              <Ionicons name="search" size={19} color={Colors.textPrimary} />
            </Pressable>
          </View>
        </View>
      </SafeAreaView>

      {loading ? (
        <ScrollView showsVerticalScrollIndicator={false}>
          <HomeSkeleton />
        </ScrollView>
      ) : error && !feed ? (
        <View style={styles.center}>
          <ErrorState
            message={error}
            onRetry={() => {
              setLoading(true);
              void loadFeed(true);
            }}
          />
        </View>
      ) : feed ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primaryBright}
              colors={[Colors.primaryBright, Colors.secondary]}
            />
          }
        >
          {/* Featured Hero Banners */}
          <HeroCarousel
            items={feed.featured}
            onSelect={openDetails}
            onToggleFavorite={toggleFavorite}
            isFavorite={(item) => Boolean(getEntry(item.type, item.id)?.isFavorite)}
          />

          {/* Quick discover pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickNavRow}
          >
            <Pressable
              onPress={() => navigation.navigate('Anime', { initialStatus: 'airing' })}
              style={styles.quickPill}
            >
              <Ionicons name="flame" size={14} color={Colors.accentPink} />
              <Text style={styles.quickPillText}>Airing Now</Text>
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('Anime', { initialSort: 'score' })}
              style={styles.quickPill}
            >
              <Ionicons name="trophy" size={14} color={Colors.gold} />
              <Text style={styles.quickPillText}>Top Anime</Text>
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('Manga', { initialSort: 'popularity' })}
              style={styles.quickPill}
            >
              <Ionicons name="book" size={14} color={Colors.secondaryBright} />
              <Text style={styles.quickPillText}>Popular Manga</Text>
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('Profile')}
              style={styles.quickPill}
            >
              <Ionicons name="heart" size={14} color={Colors.danger} />
              <Text style={styles.quickPillText}>My Library ({entries.length})</Text>
            </Pressable>
          </ScrollView>

          {/* Trending Anime */}
          <View style={styles.section}>
            <SectionHeader
              title="Trending Anime"
              icon="flame-outline"
              actionLabel="See All"
              onActionPress={() => navigation.navigate('Anime', { initialStatus: 'airing' })}
            />
            <FlatList
              horizontal
              data={feed.trendingAnime}
              keyExtractor={(item) => `trend-${item.id}`}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.listPad}
              ItemSeparatorComponent={() => <View style={{ width: Spacing.md }} />}
              renderItem={({ item }) => {
                const entry = getEntry(item.type, item.id);
                return (
                  <MediaCard
                    item={item}
                    isFavorite={entry?.isFavorite}
                    progress={entry?.progress}
                    onPress={() => openDetails(item)}
                  />
                );
              }}
            />
          </View>

          {/* Recently Released */}
          <View style={styles.section}>
            <SectionHeader
              title="Recently Released"
              icon="time-outline"
              actionLabel="Browse"
              onActionPress={() => navigation.navigate('Anime', { initialSort: 'newest' })}
            />
            <FlatList
              horizontal
              data={feed.recentlyReleased}
              keyExtractor={(item) => `recent-${item.id}`}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.listPad}
              ItemSeparatorComponent={() => <View style={{ width: Spacing.md }} />}
              renderItem={({ item }) => (
                <LandscapeCard item={item} onPress={() => openDetails(item)} />
              )}
            />
          </View>

          {/* Popular Manga */}
          <View style={styles.section}>
            <SectionHeader
              title="Popular Manga"
              icon="book-outline"
              actionLabel="See All"
              onActionPress={() => navigation.navigate('Manga', { initialSort: 'popularity' })}
            />
            <FlatList
              horizontal
              data={feed.popularManga}
              keyExtractor={(item) => `manga-${item.id}`}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.listPad}
              ItemSeparatorComponent={() => <View style={{ width: Spacing.md }} />}
              renderItem={({ item }) => {
                const entry = getEntry(item.type, item.id);
                return (
                  <MediaCard
                    item={item}
                    isFavorite={entry?.isFavorite}
                    progress={entry?.progress}
                    onPress={() => openDetails(item)}
                  />
                );
              }}
            />
          </View>

          {/* Top-Rated Anime */}
          <View style={styles.section}>
            <SectionHeader
              title="Top-Rated Anime"
              icon="trophy-outline"
              actionLabel="Rankings"
              onActionPress={() => navigation.navigate('Anime', { initialSort: 'score' })}
            />
            <FlatList
              horizontal
              data={feed.topRatedAnime}
              keyExtractor={(item) => `top-${item.id}`}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.listPad}
              ItemSeparatorComponent={() => <View style={{ width: Spacing.md }} />}
              renderItem={({ item, index }) => {
                const entry = getEntry(item.type, item.id);
                return (
                  <MediaCard
                    item={item}
                    rank={index + 1}
                    isFavorite={entry?.isFavorite}
                    progress={entry?.progress}
                    onPress={() => openDetails(item)}
                  />
                );
              }}
            />
          </View>

          {/* Personalized Recommendations */}
          <View style={styles.section}>
            <SectionHeader
              title="Recommended For You"
              subtitle={recSubtitle}
              icon="sparkles-outline"
            />
            <FlatList
              horizontal
              data={feed.recommendations}
              keyExtractor={(item) => `rec-${item.type}-${item.id}`}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.listPad}
              ItemSeparatorComponent={() => <View style={{ width: Spacing.md }} />}
              renderItem={({ item }) => {
                const entry = getEntry(item.type, item.id);
                return (
                  <MediaCard
                    item={item}
                    width={142}
                    isFavorite={entry?.isFavorite}
                    progress={entry?.progress}
                    onPress={() => openDetails(item)}
                  />
                );
              }}
            />
          </View>

          {feed.source === 'anilist' ? (
            <View style={styles.noticeCard}>
              <Ionicons name="information-circle" size={18} color={Colors.secondaryBright} />
              <Text style={styles.noticeText}>
                Primary Jikan API v4 is currently unreachable on this network. Live real-time data is seamlessly served via AniList GraphQL fallback.
              </Text>
            </View>
          ) : null}
        </ScrollView>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topSafe: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  brandTag: {
    color: Colors.textSecondary,
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: -2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(17, 15, 31, 0.85)',
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingBottom: 112,
    gap: Spacing.xl,
  },
  quickNavRow: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
    marginTop: -Spacing.sm,
  },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickPillText: {
    color: Colors.textPrimary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  section: {
    gap: 2,
  },
  listPad: {
    paddingHorizontal: Spacing.lg,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginHorizontal: Spacing.lg,
    padding: Spacing.md,
    borderRadius: Radii.md,
    backgroundColor: Colors.secondarySoft,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
  },
  noticeText: {
    flex: 1,
    color: '#BFDBFE',
    fontSize: 12,
    lineHeight: 17,
  },
});
