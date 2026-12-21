import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Radii } from '../theme/tokens';

interface StatusChipProps {
  label: string;
  tone?: 'primary' | 'blue' | 'success' | 'warning' | 'muted' | 'danger';
  small?: boolean;
}

const TONE_MAP = {
  primary: { bg: Colors.primarySoft, border: 'rgba(139, 92, 246, 0.38)', text: '#DDD6FE' },
  blue: { bg: Colors.secondarySoft, border: 'rgba(59, 130, 246, 0.38)', text: '#BFDBFE' },
  success: { bg: Colors.successSoft, border: 'rgba(16, 185, 129, 0.38)', text: '#A7F3D0' },
  warning: { bg: Colors.warningSoft, border: 'rgba(245, 158, 11, 0.38)', text: '#FDE68A' },
  danger: { bg: Colors.dangerSoft, border: 'rgba(244, 63, 94, 0.38)', text: '#FECDD3' },
  muted: { bg: Colors.surfaceHighlight, border: Colors.border, text: Colors.textSecondary },
};

export const StatusChip: React.FC<StatusChipProps> = ({
  label,
  tone = 'primary',
  small = false,
}) => {
  const palette = TONE_MAP[tone];
  return (
    <View
      style={[
        styles.chip,
        small && styles.small,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <Text style={[styles.text, small && styles.smallText, { color: palette.text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  small: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
  },
  text: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  smallText: {
    fontSize: 10,
  },
});
