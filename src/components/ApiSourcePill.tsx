import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ApiSource } from '../domain/models';
import { Colors, Radii } from '../theme/tokens';

interface ApiSourcePillProps {
  source: ApiSource;
}

export const ApiSourcePill: React.FC<ApiSourcePillProps> = ({ source }) => {
  const config =
    source === 'jikan'
      ? { dot: Colors.success, label: 'Jikan v4 Live' }
      : source === 'anilist'
      ? { dot: Colors.secondaryBright, label: 'Live · AniList Fallback' }
      : { dot: Colors.warning, label: 'Offline Cache' };

  return (
    <View style={styles.pill}>
      <View style={[styles.dot, { backgroundColor: config.dot }]} />
      <Text style={styles.text}>{config.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(17, 15, 31, 0.85)',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  text: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
});
