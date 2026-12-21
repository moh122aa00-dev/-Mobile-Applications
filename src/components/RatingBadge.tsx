import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing } from '../theme/tokens';
import { formatScore, getScoreColor } from '../utils/formatters';

interface RatingBadgeProps {
  score: number | null | undefined;
  compact?: boolean;
}

export const RatingBadge: React.FC<RatingBadgeProps> = ({ score, compact = false }) => {
  const color = getScoreColor(score);
  return (
    <View style={[styles.badge, compact && styles.compact]}>
      <Ionicons name="star" size={compact ? 10 : 12} color={color} />
      <Text style={[styles.text, compact && styles.compactText, { color }]}>
        {formatScore(score)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(10, 8, 20, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  compact: {
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    gap: 3,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  compactText: {
    fontSize: 10.5,
  },
});
