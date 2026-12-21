import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Colors, Radii, Spacing } from '../theme/tokens';

export const SkeletonBlock: React.FC<{ style?: StyleProp<ViewStyle> }> = ({ style }) => {
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.92,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return <Animated.View style={[styles.block, style, { opacity: pulse }]} />;
};

export const HomeSkeleton: React.FC = () => (
  <View style={styles.homeWrap}>
    <SkeletonBlock style={styles.hero} />
    <View style={styles.rowWrap}>
      <SkeletonBlock style={styles.title} />
      <View style={styles.cardsRow}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ gap: 8 }}>
            <SkeletonBlock style={styles.card} />
            <SkeletonBlock style={styles.cardLine} />
            <SkeletonBlock style={styles.cardLineShort} />
          </View>
        ))}
      </View>
    </View>
    <View style={styles.rowWrap}>
      <SkeletonBlock style={styles.title} />
      <View style={styles.cardsRow}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ gap: 8 }}>
            <SkeletonBlock style={styles.card} />
            <SkeletonBlock style={styles.cardLine} />
          </View>
        ))}
      </View>
    </View>
  </View>
);

export const GridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <View style={styles.grid}>
    {Array.from({ length: count }).map((_, i) => (
      <View key={i} style={styles.gridItem}>
        <SkeletonBlock style={styles.gridPoster} />
        <SkeletonBlock style={styles.cardLine} />
        <SkeletonBlock style={styles.cardLineShort} />
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  block: {
    backgroundColor: Colors.shimmerHighlight,
    borderRadius: Radii.md,
  },
  homeWrap: {
    gap: Spacing.xxl,
    paddingBottom: Spacing.xxxl,
  },
  hero: {
    width: '100%',
    height: 360,
    borderRadius: 0,
  },
  rowWrap: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  title: {
    width: 180,
    height: 22,
    borderRadius: 8,
  },
  cardsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  card: {
    width: 148,
    height: 214,
    borderRadius: Radii.lg,
  },
  cardLine: {
    width: 128,
    height: 12,
    borderRadius: 6,
  },
  cardLineShort: {
    width: 82,
    height: 10,
    borderRadius: 5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  gridItem: {
    width: '47.5%',
    gap: 8,
  },
  gridPoster: {
    width: '100%',
    aspectRatio: 0.7,
    borderRadius: Radii.lg,
  },
});
