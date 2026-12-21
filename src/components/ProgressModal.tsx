import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { ListStatus, MediaItem } from '../domain/models';
import { Colors, Gradients, Radii, Spacing } from '../theme/tokens';
import { getListStatusLabel, getUnitLabel } from '../utils/formatters';

interface ProgressModalProps {
  visible: boolean;
  item: MediaItem;
  currentStatus: ListStatus | null;
  currentProgress: number;
  onSave: (status: ListStatus | null, progress: number) => void;
  onClose: () => void;
}

export const ProgressModal: React.FC<ProgressModalProps> = ({
  visible,
  item,
  currentStatus,
  currentProgress,
  onSave,
  onClose,
}) => {
  const total = item.type === 'anime' ? item.episodes : item.chapters;
  const activeStatusKey: ListStatus = item.type === 'anime' ? 'watching' : 'reading';
  const [status, setStatus] = useState<ListStatus | null>(currentStatus);
  const [progressText, setProgressText] = useState(String(currentProgress));

  useEffect(() => {
    if (visible) {
      setStatus(currentStatus ?? activeStatusKey);
      setProgressText(String(currentProgress));
    }
  }, [visible, currentStatus, currentProgress, activeStatusKey]);

  const numericProgress = Math.max(0, parseInt(progressText || '0', 10) || 0);
  const safeProgress = total && total > 0 ? Math.min(numericProgress, total) : numericProgress;

  const statuses: ListStatus[] = [activeStatusKey, 'completed', 'plan', 'on_hold', 'dropped'];

  const adjust = (delta: number) => {
    const next = Math.max(0, numericProgress + delta);
    const capped = total && total > 0 ? Math.min(next, total) : next;
    setProgressText(String(capped));
    if (total && total > 0 && capped >= total) {
      setStatus('completed');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heading}>Update Progress</Text>
              <Text style={styles.sub} numberOfLines={1}>
                {item.title}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={18} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <Text style={styles.label}>List Status</Text>
          <View style={styles.chips}>
            {statuses.map((st) => {
              const active = status === st;
              return (
                <Pressable
                  key={st}
                  onPress={() => {
                    setStatus(st);
                    if (st === 'completed' && total) setProgressText(String(total));
                  }}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {getListStatusLabel(st, item.type)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>
            {item.type === 'anime' ? 'Episodes Watched' : 'Chapters Read'}
            {total ? ` (of ${total})` : ''}
          </Text>

          <View style={styles.stepper}>
            <Pressable onPress={() => adjust(-1)} style={styles.stepBtn}>
              <Ionicons name="remove" size={20} color={Colors.textPrimary} />
            </Pressable>

            <View style={styles.inputWrap}>
              <TextInput
                value={progressText}
                onChangeText={(t) => setProgressText(t.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
                style={styles.input}
                textAlign="center"
                placeholderTextColor={Colors.textMuted}
              />
              <Text style={styles.unit}>{getUnitLabel(item.type, safeProgress)}</Text>
            </View>

            <Pressable onPress={() => adjust(1)} style={styles.stepBtn}>
              <Ionicons name="add" size={20} color={Colors.textPrimary} />
            </Pressable>
          </View>

          {total && total > 0 ? (
            <View style={styles.quickRow}>
              <Pressable onPress={() => adjust(5)} style={styles.quickChip}>
                <Text style={styles.quickText}>+5</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setProgressText(String(total));
                  setStatus('completed');
                }}
                style={styles.quickChip}
              >
                <Text style={styles.quickText}>Mark Complete ({total})</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.footer}>
            {currentStatus ? (
              <Pressable
                onPress={() => {
                  onSave(null, 0);
                  onClose();
                }}
                style={styles.removeBtn}
              >
                <Ionicons name="trash-outline" size={16} color={Colors.danger} />
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => {
                onSave(status, safeProgress);
                onClose();
              }}
              style={styles.saveWrap}
            >
              <LinearGradient colors={Gradients.purpleBlue} style={styles.saveBtn}>
                <Text style={styles.saveText}>Save Progress</Text>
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
    backgroundColor: 'rgba(0,0,0,0.74)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Colors.borderActive,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  heading: {
    color: Colors.textPrimary,
    fontSize: 19,
    fontWeight: '800',
  },
  sub: {
    color: Colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primaryBright,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    fontWeight: '600',
  },
  chipTextActive: {
    color: Colors.textPrimary,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.borderActive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.backgroundElevated,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    height: 48,
    paddingHorizontal: 12,
    gap: 6,
  },
  input: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    minWidth: 50,
  },
  unit: {
    color: Colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: Colors.secondarySoft,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.35)',
  },
  quickText: {
    color: '#BFDBFE',
    fontSize: 12,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  removeBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.pill,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveWrap: {
    flex: 1,
    borderRadius: Radii.pill,
    overflow: 'hidden',
  },
  saveBtn: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    color: Colors.textPrimary,
    fontSize: 14.5,
    fontWeight: '800',
  },
});
