import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { MediaItem, UserReview } from '../domain/models';
import { Colors, Gradients, Radii, Spacing } from '../theme/tokens';
import { StarRatingBar } from './StarRatingBar';

interface ReviewModalProps {
  visible: boolean;
  item: MediaItem;
  existingReview?: UserReview;
  initialRating?: number | null;
  onSave: (rating: number, title: string, body: string) => void;
  onClose: () => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  visible,
  item,
  existingReview,
  initialRating,
  onSave,
  onClose,
}) => {
  const [rating, setRating] = useState(existingReview?.rating ?? initialRating ?? 8);
  const [title, setTitle] = useState(existingReview?.title ?? '');
  const [body, setBody] = useState(existingReview?.body ?? '');

  useEffect(() => {
    if (visible) {
      setRating(existingReview?.rating ?? initialRating ?? 8);
      setTitle(existingReview?.title ?? '');
      setBody(existingReview?.body ?? '');
    }
  }, [visible, existingReview, initialRating]);

  const handleSave = () => {
    onSave(rating || 8, title, body);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heading}>
                  {existingReview ? 'Edit Review' : 'Rate & Review'}
                </Text>
                <Text style={styles.sub} numberOfLines={1}>
                  {item.title}
                </Text>
              </View>
              <Pressable onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={18} color={Colors.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Your Score</Text>
              <StarRatingBar value={rating} onChange={setRating} />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Headline</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g., Unforgettable storytelling & animation"
                placeholderTextColor={Colors.textMuted}
                style={styles.input}
                maxLength={80}
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Your Thoughts</Text>
              <TextInput
                value={body}
                onChangeText={setBody}
                placeholder="Share what stood out to you — characters, art, pacing..."
                placeholderTextColor={Colors.textMuted}
                style={[styles.input, styles.textArea]}
                multiline
                textAlignVertical="top"
                maxLength={800}
              />
            </View>

            <Pressable onPress={handleSave} style={styles.saveWrap}>
              <LinearGradient colors={Gradients.purpleBlue} style={styles.saveBtn}>
                <Ionicons name="checkmark-circle" size={18} color={Colors.textPrimary} />
                <Text style={styles.saveText}>Publish Review</Text>
              </LinearGradient>
            </Pressable>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.backgroundElevated,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderTopWidth: 1,
    borderColor: Colors.borderActive,
    padding: Spacing.xl,
    gap: Spacing.lg,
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
  section: {
    gap: 8,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  textArea: {
    minHeight: 110,
  },
  saveWrap: {
    borderRadius: Radii.pill,
    overflow: 'hidden',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
  },
  saveText: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
});
