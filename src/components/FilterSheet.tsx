import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  FilterParams,
  Genre,
  MediaFilterStatus,
  MediaSortOption,
  MediaType,
} from '../domain/models';
import { Colors, Gradients, Radii, Spacing } from '../theme/tokens';
import { getYearRangeOptions } from '../utils/formatters';

interface FilterSheetProps {
  visible: boolean;
  type: MediaType;
  genres: Genre[];
  initialFilters: FilterParams;
  onApply: (next: FilterParams) => void;
  onClose: () => void;
}

const SORT_OPTIONS: Array<{ value: MediaSortOption; label: string }> = [
  { value: 'score', label: 'Top Rated' },
  { value: 'popularity', label: 'Most Popular' },
  { value: 'favorites', label: 'Most Favorited' },
  { value: 'newest', label: 'Newest' },
  { value: 'title', label: 'Title A–Z' },
];

const RATING_OPTIONS = [
  { value: null, label: 'Any' },
  { value: 6, label: '6.0+' },
  { value: 7, label: '7.0+' },
  { value: 8, label: '8.0+' },
  { value: 8.5, label: '8.5+' },
];

export const FilterSheet: React.FC<FilterSheetProps> = ({
  visible,
  type,
  genres,
  initialFilters,
  onApply,
  onClose,
}) => {
  const [genreId, setGenreId] = useState<number | null>(initialFilters.genreId ?? null);
  const [genreName, setGenreName] = useState<string | null>(initialFilters.genreName ?? null);
  const [year, setYear] = useState<number | null>(initialFilters.year ?? null);
  const [minScore, setMinScore] = useState<number | null>(initialFilters.minScore ?? null);
  const [status, setStatus] = useState<MediaFilterStatus>(initialFilters.status ?? 'all');
  const [sort, setSort] = useState<MediaSortOption>(initialFilters.sort ?? 'score');

  useEffect(() => {
    if (visible) {
      setGenreId(initialFilters.genreId ?? null);
      setGenreName(initialFilters.genreName ?? null);
      setYear(initialFilters.year ?? null);
      setMinScore(initialFilters.minScore ?? null);
      setStatus(initialFilters.status ?? 'all');
      setSort(initialFilters.sort ?? 'score');
    }
  }, [visible, initialFilters]);

  const statusOptions: Array<{ value: MediaFilterStatus; label: string }> = [
    { value: 'all', label: 'All' },
    { value: 'airing', label: type === 'anime' ? 'Airing' : 'Publishing' },
    { value: 'complete', label: 'Completed' },
    { value: 'upcoming', label: 'Upcoming' },
  ];

  const years = getYearRangeOptions().slice(0, 24);

  const handleReset = () => {
    setGenreId(null);
    setGenreName(null);
    setYear(null);
    setMinScore(null);
    setStatus('all');
    setSort('score');
  };

  const handleApply = () => {
    onApply({
      ...initialFilters,
      genreId,
      genreName,
      year,
      minScore,
      status,
      sort,
      page: 1,
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>
              Filter & Sort {type === 'anime' ? 'Anime' : 'Manga'}
            </Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {/* Sort */}
            <View style={styles.section}>
              <Text style={styles.label}>Sort By</Text>
              <View style={styles.chipGrid}>
                {SORT_OPTIONS.map((opt) => {
                  const active = sort === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => setSort(opt.value)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Status */}
            <View style={styles.section}>
              <Text style={styles.label}>Release Status</Text>
              <View style={styles.chipGrid}>
                {statusOptions.map((opt) => {
                  const active = status === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => setStatus(opt.value)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Min Score */}
            <View style={styles.section}>
              <Text style={styles.label}>Minimum Rating</Text>
              <View style={styles.chipGrid}>
                {RATING_OPTIONS.map((opt) => {
                  const active = minScore === opt.value;
                  return (
                    <Pressable
                      key={opt.label}
                      onPress={() => setMinScore(opt.value)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Year */}
            <View style={styles.section}>
              <Text style={styles.label}>Release Year</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                <Pressable
                  onPress={() => setYear(null)}
                  style={[styles.chip, year === null && styles.chipActive]}
                >
                  <Text style={[styles.chipText, year === null && styles.chipTextActive]}>
                    Any Year
                  </Text>
                </Pressable>
                {years.map((y) => {
                  const active = year === y;
                  return (
                    <Pressable
                      key={y}
                      onPress={() => setYear(y)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{y}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Genres */}
            <View style={styles.section}>
              <Text style={styles.label}>Genre</Text>
              <View style={styles.chipGrid}>
                <Pressable
                  onPress={() => {
                    setGenreId(null);
                    setGenreName(null);
                  }}
                  style={[styles.chip, genreId === null && styles.chipActive]}
                >
                  <Text style={[styles.chipText, genreId === null && styles.chipTextActive]}>
                    All Genres
                  </Text>
                </Pressable>
                {genres.slice(0, 24).map((g) => {
                  const active = genreId === g.id || genreName === g.name;
                  return (
                    <Pressable
                      key={g.id}
                      onPress={() => {
                        setGenreId(g.id);
                        setGenreName(g.name);
                      }}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {g.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable onPress={handleReset} style={styles.resetBtn}>
              <Text style={styles.resetText}>Reset</Text>
            </Pressable>
            <Pressable onPress={handleApply} style={styles.applyWrap}>
              <LinearGradient colors={Gradients.purpleBlue} style={styles.applyBtn}>
                <Text style={styles.applyText}>Apply Filters</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.backgroundElevated,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderTopWidth: 1,
    borderColor: Colors.borderActive,
    maxHeight: '86%',
    paddingBottom: Spacing.xl,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    marginTop: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: Spacing.lg,
    gap: Spacing.xl,
  },
  section: {
    gap: Spacing.sm,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hScroll: {
    gap: 8,
    paddingRight: Spacing.lg,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primaryBright,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextActive: {
    color: Colors.textPrimary,
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  resetBtn: {
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
  },
  resetText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  applyWrap: {
    flex: 1,
    borderRadius: Radii.pill,
    overflow: 'hidden',
  },
  applyBtn: {
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: {
    color: Colors.textPrimary,
    fontSize: 14.5,
    fontWeight: '800',
  },
});
