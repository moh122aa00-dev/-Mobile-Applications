import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { fetchMediaDetails } from '../api/mediaRepository';
import { ApiSourcePill } from '../components/ApiSourcePill';
import { ErrorState } from '../components/ErrorState';
import { MediaCard } from '../components/MediaCard';
import { ProgressModal } from '../components/ProgressModal';
import { RatingBadge } from '../components/RatingBadge';
import { ReviewModal } from '../components/ReviewModal';
import { SectionHeader } from '../components/SectionHeader';
import { StatusChip } from '../components/StatusChip';
import { MediaItem } from '../domain/models';
import { RootStackParamList } from '../navigation/types';
import { useLibrary } from '../store/LibraryContext';
import { Colors, Gradients, Radii, Shadows, Spacing } from '../theme/tokens';
import {
  formatCompactNumber,
  formatRelativeDate,
  formatStatusLabel,
  getListStatusLabel,
  getUnitLabel,
} from '../utils/formatters';

type DetailsRouteProp = RouteProp<RootStackParamList, 'Details'>;
type DetailsNavProp = NativeStackNavigationProp<RootStackParamList, 'Details'>;

export const DetailsScreen: React.FC = () => {
  const navigation = useNavigation<DetailsNavProp>();
  const route = useRoute<DetailsRouteProp>();
  const { id, type, anilistId, initialItem } = route.params;

  const {
    getEntry,
    reviews,
    toggleFavorite,
    setListStatus,
    setProgress,
    saveReview,
    deleteReview,
  } = useLibrary();

  const [item, setItem] = useState<MediaItem | null>(initialItem ?? null);
  const [recommendations, setRecommendations] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(!initialItem);
  const [refreshingDetail, setRefreshingDetail] = useState(Boolean(initialItem));
  const [error, setError] = useState<string | null>(null);
  const [expandedSynopsis, setExpandedSynopsis] = useState(false);

  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const loadDetails = useCallback(async () => {
    try {
      setError(null);
      const res = await fetchMediaDetails(type, id, anilistId ?? initialItem?.anilistId);
      setItem(res.item);
      setRecommendations(res.recommendations);
    } catch (err) {
      if (!initialItem) {
        setError(err instanceof Error ? err.message : 'Unable to load details.');
      }
    } finally {
      setLoading(false);
      setRefreshingDetail(false);
    }
  }, [type, id, anilistId, initialItem]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  const entry = item ? getEntry(item.type, item.id) : undefined;
  const userReview = item
    ? reviews.find((r) => r.mediaId === item.id && r.type === item.type)
    : undefined;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primaryBright} />
      </View>
    );
  }

  if (error || !item) {
    return (
      <SafeAreaView style={styles.center}>
        <ErrorState message={error || 'Title not found.'} onRetry={loadDetails} />
      </SafeAreaView>
    );
  }

  const totalUnits = item.type === 'anime' ? item.episodes : item.chapters;
  const progress = entry?.progress ?? 0;
  const progressPct =
    totalUnits && totalUnits > 0 ? Math.min(100, Math.round((progress / totalUnits) * 100)) : 0;

  const creatorsLabel =
    item.type === 'anime'
      ? item.studios.map((s) => s.name).join(', ')
      : item.authors.map((a) => a.name).join(', ');

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Cinematic Banner Header */}
        <View style={styles.bannerWrap}>
          <Image
            source={{ uri: item.bannerUrl || item.posterUrl }}
            style={styles.bannerImage}
            resizeMode="cover"
          />
          <LinearGradient colors={Gradients.heroTop} style={styles.topScrim} />
          <LinearGradient colors={Gradients.heroBottom} style={styles.bottomScrim} />

          {/* Floating Header Buttons */}
          <SafeAreaView edges={['top']} style={styles.topBar}>
            <Pressable onPress={() => navigation.goBack()} style={styles.circleBtn}>
              <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
            </Pressable>
            <View style={styles.topRight}>
              <ApiSourcePill source={item.apiSource} />
              <Pressable
                onPress={() => toggleFavorite(item)}
                style={[styles.circleBtn, entry?.isFavorite && styles.favActive]}
              >
                <Ionicons
                  name={entry?.isFavorite ? 'heart' : 'heart-outline'}
                  size={20}
                  color={entry?.isFavorite ? Colors.danger : Colors.textPrimary}
                />
              </Pressable>
            </View>
          </SafeAreaView>
        </View>

        {/* Poster + Core Title Info */}
        <View style={styles.heroInfo}>
          <View style={styles.posterFrame}>
            {item.posterUrl ? (
              <Image source={{ uri: item.posterUrl }} style={styles.poster} resizeMode="cover" />
            ) : (
              <View style={[styles.poster, styles.posterPlaceholder]}>
                <Ionicons name="image-outline" size={28} color={Colors.textMuted} />
              </View>
            )}
          </View>

          <View style={styles.titleCol}>
            <View style={styles.badgesRow}>
              <StatusChip
                label={item.type === 'anime' ? item.format || 'ANIME' : item.format || 'MANGA'}
                tone={item.type === 'anime' ? 'primary' : 'blue'}
                small
              />
              <StatusChip
                label={formatStatusLabel(item.status)}
                tone={item.status === 'Airing' ? 'success' : 'muted'}
                small
              />
            </View>
            <Text style={styles.title}>{item.title}</Text>
            {item.titleJapanese ? (
              <Text style={styles.jpTitle} numberOfLines={1}>
                {item.titleJapanese}
              </Text>
            ) : null}
            <View style={styles.scoreLine}>
              <RatingBadge score={item.score} />
              {item.rank ? <Text style={styles.rankText}>Rank #{item.rank}</Text> : null}
              {item.year ? <Text style={styles.rankText}>• {item.year}</Text> : null}
            </View>
          </View>
        </View>

        {/* Primary Action Buttons */}
        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => setProgressModalOpen(true)}
            style={styles.primaryActionWrap}
          >
            <LinearGradient colors={Gradients.purpleBlue} style={styles.primaryAction}>
              <Ionicons
                name={entry?.listStatus ? 'checkmark-done' : 'add-circle'}
                size={18}
                color={Colors.textPrimary}
              />
              <Text style={styles.primaryActionText}>
                {getListStatusLabel(entry?.listStatus ?? null, item.type)}
              </Text>
            </LinearGradient>
          </Pressable>

          <Pressable
            onPress={() => setReviewModalOpen(true)}
            style={styles.secondaryAction}
          >
            <Ionicons name="star-outline" size={18} color={Colors.gold} />
            <Text style={styles.secondaryActionText}>
              {entry?.userRating ? `${entry.userRating}/10` : 'Rate'}
            </Text>
          </Pressable>
        </View>

        {/* Interactive Episode / Chapter Progress Tracker Card */}
        <View style={styles.trackerCard}>
          <View style={styles.trackerTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.trackerTitle}>
                {item.type === 'anime' ? 'Episode Tracker' : 'Reading Tracker'}
              </Text>
              <Text style={styles.trackerSub}>
                {progress} {totalUnits ? `/ ${totalUnits}` : ''} {getUnitLabel(item.type, progress)}
                {totalUnits ? `  •  ${progressPct}%` : ''}
              </Text>
            </View>

            <View style={styles.stepperInline}>
              <Pressable
                onPress={() => setProgress(item, Math.max(0, progress - 1))}
                style={styles.stepSmall}
              >
                <Ionicons name="remove" size={16} color={Colors.textPrimary} />
              </Pressable>
              <Pressable
                onPress={() => setProgress(item, progress + 1)}
                style={styles.stepSmallPlus}
              >
                <Ionicons name="add" size={16} color={Colors.textPrimary} />
                <Text style={styles.stepPlusText}>1</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.progressTrack}>
            <LinearGradient
              colors={Gradients.purpleBlue}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.progressFill, { width: `${progressPct}%` }]}
            />
          </View>
        </View>

        {/* Quick Stats Strip */}
        <View style={styles.statsStrip}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{formatCompactNumber(item.members)}</Text>
            <Text style={styles.statLbl}>Members</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{formatCompactNumber(item.favorites)}</Text>
            <Text style={styles.statLbl}>Favorites</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statVal}>
              {item.type === 'anime'
                ? item.episodes ?? '?'
                : item.chapters ?? '?'}
            </Text>
            <Text style={styles.statLbl}>
              {item.type === 'anime' ? 'Episodes' : 'Chapters'}
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statVal}>
              {item.popularity ? `#${item.popularity}` : '—'}
            </Text>
            <Text style={styles.statLbl}>Popularity</Text>
          </View>
        </View>

        {/* Synopsis */}
        <View style={styles.sectionBlock}>
          <Text style={styles.blockTitle}>Synopsis</Text>
          <Text style={styles.synopsis} numberOfLines={expandedSynopsis ? undefined : 5}>
            {item.synopsis}
          </Text>
          {item.synopsis.length > 220 ? (
            <Pressable onPress={() => setExpandedSynopsis((p) => !p)}>
              <Text style={styles.readMore}>
                {expandedSynopsis ? 'Show Less' : 'Read More'}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* Genres */}
        {item.genres.length > 0 ? (
          <View style={styles.sectionBlock}>
            <Text style={styles.blockTitle}>Genres</Text>
            <View style={styles.genresWrap}>
              {item.genres.map((g) => (
                <View key={g.id} style={styles.genreChip}>
                  <Text style={styles.genreText}>{g.name}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* Metadata Info Card */}
        <View style={styles.infoCard}>
          {creatorsLabel ? (
            <InfoRow label={item.type === 'anime' ? 'Studios' : 'Authors'} value={creatorsLabel} />
          ) : null}
          {item.season && item.year ? (
            <InfoRow label="Season" value={`${item.season} ${item.year}`} />
          ) : null}
          {item.duration ? <InfoRow label="Duration" value={item.duration} /> : null}
          {item.volumes ? <InfoRow label="Volumes" value={String(item.volumes)} /> : null}
          {item.source ? <InfoRow label="Source" value={item.source} /> : null}
          {item.rating ? <InfoRow label="Rating" value={item.rating} /> : null}
          {item.airedFrom ? (
            <InfoRow
              label={item.type === 'anime' ? 'Aired' : 'Published'}
              value={item.airedTo ? `${item.airedFrom} → ${item.airedTo}` : item.airedFrom}
            />
          ) : null}
          {refreshingDetail ? (
            <View style={styles.syncRow}>
              <ActivityIndicator size="small" color={Colors.primaryBright} />
              <Text style={styles.syncText}>Syncing full details...</Text>
            </View>
          ) : null}
        </View>

        {/* Trailer Button */}
        {item.trailerUrl ? (
          <Pressable
            onPress={() => Linking.openURL(item.trailerUrl!)}
            style={styles.trailerBtn}
          >
            <Ionicons name="play-circle" size={22} color={Colors.danger} />
            <Text style={styles.trailerText}>Watch Official Trailer</Text>
            <Ionicons name="open-outline" size={16} color={Colors.textMuted} />
          </Pressable>
        ) : null}

        {/* User Review Section */}
        <View style={styles.sectionBlock}>
          <View style={styles.reviewHeader}>
            <Text style={styles.blockTitle}>Your Review</Text>
            <Pressable onPress={() => setReviewModalOpen(true)}>
              <Text style={styles.readMore}>
                {userReview ? 'Edit Review' : '+ Write Review'}
              </Text>
            </Pressable>
          </View>

          {userReview ? (
            <View style={styles.reviewCard}>
              <View style={styles.reviewTop}>
                <View style={styles.reviewRating}>
                  <Ionicons name="star" size={13} color={Colors.gold} />
                  <Text style={styles.reviewRatingText}>{userReview.rating}/10</Text>
                </View>
                <Text style={styles.reviewDate}>{formatRelativeDate(userReview.updatedAt)}</Text>
                <Pressable onPress={() => deleteReview(userReview.id)}>
                  <Ionicons name="trash-outline" size={16} color={Colors.danger} />
                </Pressable>
              </View>
              <Text style={styles.reviewTitle}>{userReview.title}</Text>
              {userReview.body ? <Text style={styles.reviewBody}>{userReview.body}</Text> : null}
            </View>
          ) : (
            <Pressable onPress={() => setReviewModalOpen(true)} style={styles.reviewEmpty}>
              <Ionicons name="create-outline" size={20} color={Colors.primaryBright} />
              <Text style={styles.reviewEmptyText}>
                Add your personal rating and thoughts for {item.title}
              </Text>
            </Pressable>
          )}
        </View>

        {/* Related Recommendations */}
        {recommendations.length > 0 ? (
          <View style={styles.recSection}>
            <SectionHeader title="More Like This" icon="sparkles-outline" />
            <FlatList
              horizontal
              data={recommendations}
              keyExtractor={(rec) => `rel-${rec.type}-${rec.id}`}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: Spacing.lg }}
              ItemSeparatorComponent={() => <View style={{ width: Spacing.md }} />}
              renderItem={({ item: rec }) => (
                <MediaCard
                  item={rec}
                  width={136}
                  onPress={() =>
                    navigation.push('Details', {
                      id: rec.id,
                      type: rec.type,
                      anilistId: rec.anilistId,
                      initialItem: rec,
                    })
                  }
                />
              )}
            />
          </View>
        ) : null}
      </ScrollView>

      <ProgressModal
        visible={progressModalOpen}
        item={item}
        currentStatus={entry?.listStatus ?? null}
        currentProgress={progress}
        onSave={(status, prog) => {
          setListStatus(item, status);
          if (status !== null) {
            setProgress(item, prog);
          }
        }}
        onClose={() => setProgressModalOpen(false)}
      />

      <ReviewModal
        visible={reviewModalOpen}
        item={item}
        existingReview={userReview}
        initialRating={entry?.userRating}
        onSave={(rating, title, body) => saveReview({ item, rating, title, body })}
        onClose={() => setReviewModalOpen(false)}
      />
    </View>
  );
};

const InfoRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingBottom: 48,
    gap: Spacing.lg,
  },
  bannerWrap: {
    height: 250,
    position: 'relative',
    backgroundColor: Colors.surface,
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  bottomScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 160,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(10, 8, 20, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  favActive: {
    backgroundColor: Colors.dangerSoft,
    borderColor: Colors.danger,
  },
  heroInfo: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    marginTop: -68,
    alignItems: 'flex-end',
  },
  posterFrame: {
    width: 112,
    height: 162,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 2,
    borderColor: Colors.borderActive,
    ...Shadows.card,
  },
  poster: {
    width: '100%',
    height: '100%',
  },
  posterPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
    gap: 6,
    paddingBottom: 4,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  jpTitle: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  scoreLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  rankText: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: Spacing.lg,
  },
  primaryActionWrap: {
    flex: 1,
    borderRadius: Radii.pill,
    overflow: 'hidden',
    ...Shadows.glow,
  },
  primaryAction: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryActionText: {
    color: Colors.textPrimary,
    fontSize: 14.5,
    fontWeight: '800',
  },
  secondaryAction: {
    height: 48,
    paddingHorizontal: 20,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  secondaryActionText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  trackerCard: {
    marginHorizontal: Spacing.lg,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  trackerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  trackerTitle: {
    color: Colors.textPrimary,
    fontSize: 14.5,
    fontWeight: '700',
  },
  trackerSub: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  stepperInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepSmall: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepSmallPlus: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: Colors.primaryDark,
    borderWidth: 1,
    borderColor: Colors.primaryBright,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  stepPlusText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.surfaceHighlight,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.border,
  },
  statVal: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  statLbl: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  sectionBlock: {
    paddingHorizontal: Spacing.lg,
    gap: 8,
  },
  blockTitle: {
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  synopsis: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
  readMore: {
    color: Colors.primaryBright,
    fontSize: 13,
    fontWeight: '700',
  },
  genresWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genreChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.35)',
  },
  genreText: {
    color: '#E9D5FF',
    fontSize: 12,
    fontWeight: '700',
  },
  infoCard: {
    marginHorizontal: Spacing.lg,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  infoLabel: {
    color: Colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  infoValue: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
  },
  syncText: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  trailerBtn: {
    marginHorizontal: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 13,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.4)',
  },
  trailerText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewCard: {
    padding: Spacing.md,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderActive,
    gap: 6,
  },
  reviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reviewRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    backgroundColor: Colors.goldSoft,
  },
  reviewRatingText: {
    color: Colors.gold,
    fontSize: 12,
    fontWeight: '800',
  },
  reviewDate: {
    flex: 1,
    color: Colors.textMuted,
    fontSize: 11.5,
  },
  reviewTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  reviewBody: {
    color: Colors.textSecondary,
    fontSize: 13.5,
    lineHeight: 20,
  },
  reviewEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.borderActive,
  },
  reviewEmptyText: {
    flex: 1,
    color: Colors.textSecondary,
    fontSize: 13,
  },
  recSection: {
    marginTop: Spacing.sm,
  },
});
