import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { retryJikanPrimary, subscribeApiStatus } from '../api/mediaRepository';
import { ApiSourcePill } from '../components/ApiSourcePill';
import { EmptyState } from '../components/EmptyState';
import { StatCard } from '../components/StatCard';
import { StatusChip } from '../components/StatusChip';
import { ApiSource, ListStatus, UserLibraryEntry } from '../domain/models';
import { RootStackParamList, TabParamList } from '../navigation/types';
import { storageService } from '../storage/storageService';
import { useLibrary } from '../store/LibraryContext';
import { Colors, Gradients, Radii, Spacing } from '../theme/tokens';
import {
  formatRelativeDate,
  getListStatusLabel,
  getUnitLabel,
} from '../utils/formatters';

type ProfileTab = 'watchlist' | 'reading' | 'favorites' | 'reviews';

type ProfileNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Profile'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<ProfileNavProp>();
  const {
    entries,
    reviews,
    profile,
    stats,
    incrementProgress,
    deleteReview,
    updateProfile,
  } = useLibrary();

  const [activeTab, setActiveTab] = useState<ProfileTab>('watchlist');
  const [statusFilter, setStatusFilter] = useState<ListStatus | 'all'>('all');
  const [apiSource, setApiSource] = useState<ApiSource>('jikan');
  const [editOpen, setEditOpen] = useState(false);
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [bioInput, setBioInput] = useState(profile.bio);
  const [cacheNotice, setCacheNotice] = useState<string | null>(null);

  useEffect(() => subscribeApiStatus((src) => setApiSource(src)), []);

  const filteredEntries = useMemo(() => {
    if (activeTab === 'favorites') {
      return entries.filter((e) => e.isFavorite);
    }
    if (activeTab === 'watchlist') {
      return entries.filter(
        (e) =>
          e.type === 'anime' &&
          e.listStatus !== null &&
          (statusFilter === 'all' || e.listStatus === statusFilter)
      );
    }
    if (activeTab === 'reading') {
      return entries.filter(
        (e) =>
          e.type === 'manga' &&
          e.listStatus !== null &&
          (statusFilter === 'all' || e.listStatus === statusFilter)
      );
    }
    return [];
  }, [entries, activeTab, statusFilter]);

  const openEntry = (entry: UserLibraryEntry) => {
    navigation.navigate('Details', {
      id: entry.mediaId,
      type: entry.type,
    });
  };

  const handleClearCache = async () => {
    await storageService.clearApiCache();
    retryJikanPrimary();
    setCacheNotice('API cache cleared & primary Jikan endpoint reset.');
    setTimeout(() => setCacheNotice(null), 3000);
  };

  const confirmDeleteReview = (id: string) => {
    if (Platform.OS === 'web') {
      deleteReview(id);
      return;
    }
    Alert.alert('Delete Review', 'Are you sure you want to remove this review?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteReview(id) },
    ]);
  };

  const subFilters: Array<{ key: ListStatus | 'all'; label: string }> =
    activeTab === 'watchlist'
      ? [
          { key: 'all', label: 'All' },
          { key: 'watching', label: 'Watching' },
          { key: 'completed', label: 'Completed' },
          { key: 'plan', label: 'Planned' },
          { key: 'on_hold', label: 'On Hold' },
        ]
      : activeTab === 'reading'
      ? [
          { key: 'all', label: 'All' },
          { key: 'reading', label: 'Reading' },
          { key: 'completed', label: 'Completed' },
          { key: 'plan', label: 'Planned' },
          { key: 'on_hold', label: 'On Hold' },
        ]
      : [];

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Profile Header Gradient */}
        <LinearGradient colors={Gradients.profileHeader} style={styles.heroHeader}>
          <SafeAreaView edges={['top']}>
            <View style={styles.heroTopRow}>
              <ApiSourcePill source={apiSource} />
              <Pressable
                onPress={() => {
                  setNameInput(profile.displayName);
                  setBioInput(profile.bio);
                  setEditOpen(true);
                }}
                style={styles.editBtn}
              >
                <Ionicons name="create-outline" size={16} color={Colors.textPrimary} />
                <Text style={styles.editText}>Edit</Text>
              </Pressable>
            </View>

            <View style={styles.identityRow}>
              <LinearGradient colors={Gradients.purpleBlue} style={styles.avatar}>
                <Text style={styles.avatarText}>{profile.avatarInitials}</Text>
              </LinearGradient>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.displayName}>{profile.displayName}</Text>
                <Text style={styles.bio}>{profile.bio}</Text>
                <View style={styles.miniRow}>
                  <StatusChip label={`${stats.totalAnime} Anime`} tone="primary" small />
                  <StatusChip label={`${stats.totalManga} Manga`} tone="blue" small />
                  {stats.averageRating ? (
                    <StatusChip label={`Avg ${stats.averageRating}★`} tone="warning" small />
                  ) : null}
                </View>
              </View>
            </View>
          </SafeAreaView>
        </LinearGradient>

        {/* KPI Stats Grid */}
        <View style={styles.statsGrid}>
          <StatCard
            label="Episodes Watched"
            value={stats.watchedEpisodes}
            icon="tv-outline"
            accentColor={Colors.primaryBright}
          />
          <StatCard
            label="Chapters Read"
            value={stats.completedChapters}
            icon="book-outline"
            accentColor={Colors.secondaryBright}
          />
          <StatCard
            label="Favorites"
            value={stats.favoriteCount}
            icon="heart-outline"
            accentColor={Colors.danger}
          />
          <StatCard
            label="Reviews Written"
            value={stats.reviewCount}
            icon="star-outline"
            accentColor={Colors.gold}
          />
        </View>

        {/* Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {(
            [
              { key: 'watchlist', label: 'Watchlist', icon: 'tv-outline' },
              { key: 'reading', label: 'Reading List', icon: 'book-outline' },
              { key: 'favorites', label: 'Favorites', icon: 'heart-outline' },
              { key: 'reviews', label: 'Reviews', icon: 'chatbubble-ellipses-outline' },
            ] as Array<{ key: ProfileTab; label: string; icon: keyof typeof Ionicons.glyphMap }>
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  setActiveTab(tab.key);
                  setStatusFilter('all');
                }}
                style={[styles.tabPill, active && styles.tabPillActive]}
              >
                <Ionicons
                  name={tab.icon}
                  size={15}
                  color={active ? Colors.textPrimary : Colors.textMuted}
                />
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Status Sub-Filters */}
        {subFilters.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.subFilterRow}
          >
            {subFilters.map((sf) => {
              const active = statusFilter === sf.key;
              return (
                <Pressable
                  key={sf.key}
                  onPress={() => setStatusFilter(sf.key)}
                  style={[styles.subChip, active && styles.subChipActive]}
                >
                  <Text style={[styles.subChipText, active && styles.subChipTextActive]}>
                    {sf.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        {/* List Content */}
        <View style={styles.listWrap}>
          {activeTab === 'reviews' ? (
            reviews.length === 0 ? (
              <EmptyState
                icon="star-outline"
                title="No reviews yet"
                subtitle="Open any anime or manga details page to leave a rating and review."
                actionLabel="Explore Anime"
                onAction={() => navigation.navigate('Anime')}
              />
            ) : (
              reviews.map((rev) => (
                <Pressable
                  key={rev.id}
                  onPress={() =>
                    navigation.navigate('Details', { id: rev.mediaId, type: rev.type })
                  }
                  style={styles.reviewCard}
                >
                  <Image source={{ uri: rev.posterUrl }} style={styles.reviewPoster} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={styles.reviewTop}>
                      <Text style={styles.reviewMedia} numberOfLines={1}>
                        {rev.mediaTitle}
                      </Text>
                      <Pressable onPress={() => confirmDeleteReview(rev.id)}>
                        <Ionicons name="trash-outline" size={16} color={Colors.danger} />
                      </Pressable>
                    </View>
                    <View style={styles.reviewMeta}>
                      <View style={styles.ratingBadge}>
                        <Ionicons name="star" size={11} color={Colors.gold} />
                        <Text style={styles.ratingText}>{rev.rating}/10</Text>
                      </View>
                      <Text style={styles.reviewDate}>{formatRelativeDate(rev.updatedAt)}</Text>
                    </View>
                    <Text style={styles.reviewTitle}>{rev.title}</Text>
                    {rev.body ? (
                      <Text style={styles.reviewBody} numberOfLines={3}>
                        {rev.body}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              ))
            )
          ) : filteredEntries.length === 0 ? (
            <EmptyState
              icon={
                activeTab === 'favorites'
                  ? 'heart-outline'
                  : activeTab === 'reading'
                  ? 'book-outline'
                  : 'tv-outline'
              }
              title={
                activeTab === 'favorites'
                  ? 'No favorites saved yet'
                  : activeTab === 'reading'
                  ? 'Your reading list is empty'
                  : 'Your watchlist is empty'
              }
              subtitle="Discover titles from the live feed and track your episodes, chapters, and favorites."
              actionLabel={activeTab === 'reading' ? 'Browse Manga' : 'Browse Anime'}
              onAction={() =>
                navigation.navigate(activeTab === 'reading' ? 'Manga' : 'Anime')
              }
            />
          ) : (
            filteredEntries.map((entry) => {
              const pct =
                entry.totalUnits && entry.totalUnits > 0
                  ? Math.min(100, Math.round((entry.progress / entry.totalUnits) * 100))
                  : null;
              return (
                <Pressable
                  key={`${entry.type}:${entry.mediaId}`}
                  onPress={() => openEntry(entry)}
                  style={styles.entryCard}
                >
                  <Image source={{ uri: entry.posterUrl }} style={styles.entryPoster} />
                  <View style={styles.entryInfo}>
                    <View style={styles.entryTop}>
                      <Text style={styles.entryTitle} numberOfLines={1}>
                        {entry.title}
                      </Text>
                      {entry.isFavorite ? (
                        <Ionicons name="heart" size={16} color={Colors.danger} />
                      ) : null}
                    </View>

                    <View style={styles.entryBadges}>
                      <StatusChip
                        label={entry.type === 'anime' ? 'ANIME' : 'MANGA'}
                        tone={entry.type === 'anime' ? 'primary' : 'blue'}
                        small
                      />
                      {entry.listStatus ? (
                        <StatusChip
                          label={getListStatusLabel(entry.listStatus, entry.type)}
                          tone={entry.listStatus === 'completed' ? 'success' : 'muted'}
                          small
                        />
                      ) : null}
                      {entry.userRating ? (
                        <StatusChip label={`${entry.userRating}★`} tone="warning" small />
                      ) : null}
                    </View>

                    <View style={styles.progressRow}>
                      <Text style={styles.progressLabel}>
                        {entry.progress}
                        {entry.totalUnits ? ` / ${entry.totalUnits}` : ''}{' '}
                        {getUnitLabel(entry.type, entry.progress)}
                      </Text>
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          incrementProgress(entry.type, entry.mediaId, 1);
                        }}
                        style={styles.incBtn}
                      >
                        <Ionicons name="add" size={14} color={Colors.textPrimary} />
                        <Text style={styles.incText}>1</Text>
                      </Pressable>
                    </View>

                    {pct !== null ? (
                      <View style={styles.barTrack}>
                        <View style={[styles.barFill, { width: `${pct}%` }]} />
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              );
            })
          )}
        </View>

        {/* Data & Cache Settings */}
        <View style={styles.settingsCard}>
          <Text style={styles.settingsTitle}>Data Source & Cache</Text>
          <Text style={styles.settingsDesc}>
            Primary API: Jikan v4 (api.jikan.moe). Automatic live fallback to AniList GraphQL if Jikan is unreachable.
          </Text>
          <Pressable onPress={handleClearCache} style={styles.cacheBtn}>
            <Ionicons name="refresh-circle-outline" size={18} color={Colors.primaryBright} />
            <Text style={styles.cacheBtnText}>Clear Cache & Retry Jikan v4</Text>
          </Pressable>
          {cacheNotice ? <Text style={styles.cacheNotice}>{cacheNotice}</Text> : null}
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={editOpen} transparent animationType="fade" onRequestClose={() => setEditOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setEditOpen(false)}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <TextInput
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="Display Name"
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />
            <TextInput
              value={bioInput}
              onChangeText={setBioInput}
              placeholder="Short bio"
              placeholderTextColor={Colors.textMuted}
              style={[styles.input, { height: 76 }]}
              multiline
            />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setEditOpen(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  updateProfile({
                    displayName: nameInput.trim() || 'Anime Explorer',
                    bio: bioInput.trim() || 'Tracking my favorite anime & manga worlds.',
                  });
                  setEditOpen(false);
                }}
                style={styles.saveWrap}
              >
                <LinearGradient colors={Gradients.purpleBlue} style={styles.saveBtn}>
                  <Text style={styles.saveText}>Save</Text>
                </LinearGradient>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    paddingBottom: 118,
    gap: Spacing.lg,
  },
  heroHeader: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  editText: {
    color: Colors.textPrimary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  avatarText: {
    color: Colors.textPrimary,
    fontSize: 26,
    fontWeight: '800',
  },
  displayName: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  bio: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  miniRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    marginTop: -Spacing.sm,
  },
  tabsRow: {
    paddingHorizontal: Spacing.lg,
    gap: 8,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabPillActive: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryBright,
  },
  tabText: {
    color: Colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  tabTextActive: {
    color: Colors.textPrimary,
  },
  subFilterRow: {
    paddingHorizontal: Spacing.lg,
    gap: 8,
    marginTop: -Spacing.xs,
  },
  subChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  subChipActive: {
    backgroundColor: Colors.secondarySoft,
    borderColor: Colors.secondaryBright,
  },
  subChipText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  subChipTextActive: {
    color: '#BFDBFE',
  },
  listWrap: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  entryCard: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.sm,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  entryPoster: {
    width: 72,
    height: 104,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
  },
  entryInfo: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 2,
    gap: 6,
  },
  entryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  entryTitle: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  entryBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLabel: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  incBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primaryDark,
    borderWidth: 1,
    borderColor: Colors.primaryBright,
  },
  incText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  barTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.surfaceHighlight,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: Colors.primaryBright,
  },
  reviewCard: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reviewPoster: {
    width: 60,
    height: 88,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceElevated,
  },
  reviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reviewMedia: {
    flex: 1,
    color: Colors.primaryBright,
    fontSize: 12.5,
    fontWeight: '700',
  },
  reviewMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.pill,
    backgroundColor: Colors.goldSoft,
  },
  ratingText: {
    color: Colors.gold,
    fontSize: 11,
    fontWeight: '800',
  },
  reviewDate: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  reviewTitle: {
    color: Colors.textPrimary,
    fontSize: 14.5,
    fontWeight: '700',
  },
  reviewBody: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  settingsCard: {
    marginHorizontal: Spacing.lg,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  settingsTitle: {
    color: Colors.textPrimary,
    fontSize: 14.5,
    fontWeight: '700',
  },
  settingsDesc: {
    color: Colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  cacheBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.borderActive,
    marginTop: 4,
  },
  cacheBtnText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  cacheNotice: {
    color: Colors.success,
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.74)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.borderActive,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: 19,
    fontWeight: '800',
  },
  input: {
    backgroundColor: Colors.backgroundElevated,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    paddingHorizontal: 18,
    justifyContent: 'center',
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cancelText: {
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  saveWrap: {
    flex: 1,
    borderRadius: Radii.pill,
    overflow: 'hidden',
  },
  saveBtn: {
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
});
