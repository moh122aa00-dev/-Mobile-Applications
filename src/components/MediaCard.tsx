import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { MediaItem } from '../domain/models';
import { Colors, Gradients, Radii, Shadows, Spacing } from '../theme/tokens';
import { getUnitLabel } from '../utils/formatters';
import { AnimatedPressable } from './AnimatedPressable';
import { RatingBadge } from './RatingBadge';

interface MediaCardProps {
  item: MediaItem;
  width?: number;
  isFavorite?: boolean;
  progress?: number;
  onPress: () => void;
  rank?: number;
}

export const MediaCard: React.FC<MediaCardProps> = ({
  item,
  width = 148,
  isFavorite = false,
  progress,
  onPress,
  rank,
}) => {
  const height = Math.round(width * 1.44);
  const totalUnits = item.type === 'anime' ? item.episodes : item.chapters;
  const pct =
    progress && totalUnits && totalUnits > 0
      ? Math.min(100, Math.round((progress / totalUnits) * 100))
      : null;

  return (
    <AnimatedPressable onPress={onPress} style={[styles.container, { width }]}>
      <View style={[styles.posterWrap, { width, height }]}>
        {item.posterUrl ? (
          <Image source={{ uri: item.posterUrl }} style={styles.poster} resizeMode="cover" />
        ) : (
          <View style={[styles.poster, styles.placeholder]}>
            <Ionicons name="film-outline" size={28} color={Colors.textMuted} />
          </View>
        )}

        <LinearGradient colors={Gradients.posterBottom} style={styles.bottomFade} />

        {/* Top badges */}
        <View style={styles.topRow}>
          {rank ? (
            <View style={styles.rankBadge}>
              <Text style={styles.rankText}>#{rank}</Text>
            </View>
          ) : (
            <RatingBadge score={item.score} compact />
          )}
          {isFavorite ? (
            <View style={styles.favBadge}>
              <Ionicons name="heart" size={12} color={Colors.danger} />
            </View>
          ) : null}
        </View>

        {/* Bottom metadata inside poster */}
        <View style={styles.bottomMeta}>
          {rank ? <RatingBadge score={item.score} compact /> : null}
          {totalUnits ? (
            <View style={styles.unitPill}>
              <Text style={styles.unitText}>
                {totalUnits} {getUnitLabel(item.type, totalUnits)}
              </Text>
            </View>
          ) : item.format ? (
            <View style={styles.unitPill}>
              <Text style={styles.unitText}>{item.format}</Text>
            </View>
          ) : null}
        </View>

        {pct !== null ? (
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${pct}%` }]} />
          </View>
        ) : null}
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {item.title}
      </Text>
      <Text style={styles.meta} numberOfLines={1}>
        {[item.year, item.genres[0]?.name || item.status].filter(Boolean).join(' • ') ||
          (item.type === 'anime' ? 'Anime' : 'Manga')}
      </Text>
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  posterWrap: {
    borderRadius: Radii.lg,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  poster: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceElevated,
  },
  bottomFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '46%',
  },
  topRow: {
    position: 'absolute',
    top: Spacing.sm,
    left: Spacing.sm,
    right: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rankBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primaryDark,
    borderWidth: 1,
    borderColor: Colors.primaryBright,
  },
  rankText: {
    color: Colors.textPrimary,
    fontSize: 10.5,
    fontWeight: '800',
  },
  favBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(10, 8, 20, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.45)',
  },
  bottomMeta: {
    position: 'absolute',
    left: Spacing.sm,
    right: Spacing.sm,
    bottom: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  unitPill: {
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(17, 15, 31, 0.86)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.25)',
  },
  unitText: {
    color: Colors.textPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
  progressTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 3.5,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primaryBright,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '700',
    marginTop: 2,
  },
  meta: {
    color: Colors.textMuted,
    fontSize: 11.5,
    fontWeight: '500',
  },
});
