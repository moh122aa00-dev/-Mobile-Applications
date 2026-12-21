import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii } from '../theme/tokens';

interface StarRatingBarProps {
  value: number;
  onChange: (rating: number) => void;
}

export const StarRatingBar: React.FC<StarRatingBarProps> = ({ value, onChange }) => {
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
          const active = num <= value;
          return (
            <Pressable
              key={num}
              onPress={() => onChange(num)}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>{num}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.captionRow}>
        <Ionicons name="star" size={14} color={Colors.gold} />
        <Text style={styles.caption}>
          {value > 0 ? `${value} / 10` : 'Tap a number to rate'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: {
    width: 34,
    height: 34,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryBright,
  },
  pillText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  pillTextActive: {
    color: Colors.textPrimary,
  },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  caption: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
});
