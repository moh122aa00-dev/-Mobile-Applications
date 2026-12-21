import React, { ComponentRef, useEffect, useRef, useState } from 'react';
import {
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { MediaItem } from '../domain/models';
import { Colors, Gradients, Radii, Shadows, Spacing } from '../theme/tokens';
import { RatingBadge } from './RatingBadge';
import { StatusChip } from './StatusChip';

interface HeroCarouselProps {
  items: MediaItem[];
  onSelect: (item: MediaItem) => void;
  onToggleFavorite: (item: MediaItem) => void;
  isFavorite: (item: MediaItem) => boolean;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({
  items,
  onSelect,
  onToggleFavorite,
  isFavorite,
}) => {
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = Math.min(windowWidth, 920);
  const heroHeight = Math.min(Math.max(Math.round(windowWidth * 0.92), 340), 420);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % items.length;
        scrollRef.current?.scrollTo({ x: next * cardWidth, animated: true });
        return next;
      });
    }, 5500);
    return () => clearInterval(timer);
  }, [items.length, cardWidth]);

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / cardWidth);
    if (idx >= 0 && idx < items.length) {
      setActiveIndex(idx);
    }
  };

  if (items.length === 0) return null;

  return (
    <View style={styles.wrapper}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumEnd}
        scrollEventThrottle={16}
        style={{ width: cardWidth }}
      >
        {items.map((item) => {
          const fav = isFavorite(item);
          const imageUri = item.bannerUrl || item.posterUrl;
          return (
            <View key={item.id} style={[styles.slide, { width: cardWidth, height: heroHeight }]}>
              <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
              <LinearGradient colors={Gradients.heroTop} style={styles.topScrim} />
              <LinearGradient colors={Gradients.heroBottom} style={styles.bottomScrim} />

              <View style={styles.content}>
                <View style={styles.metaRow}>
                  <StatusChip label="FEATURED" tone="primary" small />
                  <RatingBadge score={item.score} compact />
                  {item.year ? <Text style={styles.year}>{item.year}</Text> : null}
                  {item.episodes ? (
                    <Text style={styles.year}>• {item.episodes} eps</Text>
                  ) : null}
                </View>

                <Text style={styles.title} numberOfLines={2}>
                  {item.title}
                </Text>

                <View style={styles.genresRow}>
                  {item.genres.slice(0, 3).map((g) => (
                    <View key={g.id} style={styles.genrePill}>
                      <Text style={styles.genreText}>{g.name}</Text>
                    </View>
                  ))}
                </View>

                <Text style={styles.synopsis} numberOfLines={2}>
                  {item.synopsis}
                </Text>

                <View style={styles.actions}>
                  <Pressable
                    onPress={() => onSelect(item)}
                    style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.88 }]}
                  >
                    <LinearGradient
                      colors={Gradients.purpleBlue}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.primaryBtnGrad}
                    >
                      <Ionicons name="sparkles" size={16} color={Colors.textPrimary} />
                      <Text style={styles.primaryBtnText}>Explore Details</Text>
                    </LinearGradient>
                  </Pressable>

                  <Pressable
                    onPress={() => onToggleFavorite(item)}
                    style={({ pressed }) => [
                      styles.iconBtn,
                      fav && styles.iconBtnActive,
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Ionicons
                      name={fav ? 'heart' : 'heart-outline'}
                      size={20}
                      color={fav ? Colors.danger : Colors.textPrimary}
                    />
                  </Pressable>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Pagination dots */}
      <View style={styles.dots}>
        {items.map((item, idx) => (
          <Pressable
            key={item.id}
            onPress={() => {
              setActiveIndex(idx);
              scrollRef.current?.scrollTo({ x: idx * cardWidth, animated: true });
            }}
            style={[styles.dot, idx === activeIndex && styles.dotActive]}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    position: 'relative',
  },
  slide: {
    position: 'relative',
    justifyContent: 'flex-end',
    backgroundColor: Colors.surface,
  },
  image: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 110,
  },
  bottomScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '76%',
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl + 8,
    gap: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  year: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  genresRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  genrePill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  genreText: {
    color: '#E9E5FF',
    fontSize: 11,
    fontWeight: '600',
  },
  synopsis: {
    color: Colors.textSecondary,
    fontSize: 13.5,
    lineHeight: 19,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  primaryBtn: {
    borderRadius: Radii.pill,
    overflow: 'hidden',
    ...Shadows.glow,
  },
  primaryBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  primaryBtnText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(17, 15, 31, 0.85)',
    borderWidth: 1,
    borderColor: Colors.borderActive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnActive: {
    backgroundColor: Colors.dangerSoft,
    borderColor: Colors.danger,
  },
  dots: {
    position: 'absolute',
    bottom: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  dotActive: {
    width: 24,
    backgroundColor: Colors.primaryBright,
  },
});
