import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { MediaItem } from '../domain/models';
import { Colors, Gradients, Radii, Shadows, Spacing } from '../theme/tokens';
import { formatStatusLabel, getUnitLabel } from '../utils/formatters';
import { AnimatedPressable } from './AnimatedPressable';
import { RatingBadge } from './RatingBadge';
import { StatusChip } from './StatusChip';

interface LandscapeCardProps {
  item: MediaItem;
  width?: number;
  onPress: () => void;
}

export const LandscapeCard: React.FC<LandscapeCardProps> = ({
  item,
  width = 272,
  onPress,
}) => {
  const imageUri = item.bannerUrl || item.posterUrl;
  const total = item.type === 'anime' ? item.episodes : item.chapters;

  return (
    <AnimatedPressable onPress={onPress} style={[styles.card, { width }]}>
      <View style={styles.imageWrap}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={[styles.image, styles.placeholder]}>
            <Ionicons name="sparkles-outline" size={26} color={Colors.primaryBright} />
          </View>
        )}
        <LinearGradient colors={Gradients.posterBottom} style={styles.gradient} />

        <View style={styles.topRow}>
          <StatusChip
            label={item.type === 'anime' ? 'ANIME' : 'MANGA'}
            tone={item.type === 'anime' ? 'primary' : 'blue'}
            small
          />
          <RatingBadge score={item.score} compact />
        </View>

        <View style={styles.bottomRow}>
          <Text style={styles.title} numberOfLines={1}>
            {item.title}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.meta} numberOfLines={1}>
              {[
                formatStatusLabel(item.status),
                total ? `${total} ${getUnitLabel(item.type, total)}` : null,
                item.genres[0]?.name,
              ]
                .filter(Boolean)
                .join(' • ')}
            </Text>
            <View style={styles.playDot}>
              <Ionicons name="arrow-forward" size={12} color={Colors.textPrimary} />
            </View>
          </View>
        </View>
      </View>
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.lg,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  imageWrap: {
    width: '100%',
    height: 152,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceElevated,
  },
  gradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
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
  bottomRow: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    bottom: Spacing.md,
    gap: 3,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  meta: {
    color: Colors.textSecondary,
    fontSize: 11.5,
    flex: 1,
  },
  playDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(139, 92, 246, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
