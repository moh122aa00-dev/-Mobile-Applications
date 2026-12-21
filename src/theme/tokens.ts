export const Colors = {
  // Core OLED dark surfaces (black, purple, dark blue)
  background: '#06050B',
  backgroundElevated: '#0B0A14',
  surface: '#110F1F',
  surfaceElevated: '#18152B',
  surfaceHighlight: '#221D3A',
  surfaceGlass: 'rgba(17, 15, 31, 0.88)',
  surfaceGlassLight: 'rgba(24, 21, 43, 0.72)',

  // Borders
  border: '#272242',
  borderSubtle: 'rgba(139, 92, 246, 0.16)',
  borderActive: 'rgba(168, 85, 247, 0.55)',

  // Brand accents (purple & electric blue)
  primary: '#8B5CF6',
  primaryBright: '#A855F7',
  primaryDark: '#6D28D9',
  primarySoft: 'rgba(139, 92, 246, 0.18)',

  secondary: '#3B82F6',
  secondaryBright: '#60A5FA',
  secondaryDark: '#1D4ED8',
  secondarySoft: 'rgba(59, 130, 246, 0.16)',

  accentCyan: '#22D3EE',
  accentPink: '#EC4899',

  // Typography
  textPrimary: '#F5F3FF',
  textSecondary: '#B3ADD1',
  textMuted: '#78719B',
  textInverse: '#06050B',

  // Semantic
  gold: '#FBBF24',
  goldSoft: 'rgba(251, 191, 36, 0.16)',
  success: '#10B981',
  successSoft: 'rgba(16, 185, 129, 0.16)',
  danger: '#F43F5E',
  dangerSoft: 'rgba(244, 63, 94, 0.16)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.16)',

  // Overlays
  overlayDark: 'rgba(6, 5, 11, 0.75)',
  overlayCard: 'rgba(6, 5, 11, 0.58)',
  shimmerBase: '#151226',
  shimmerHighlight: '#241F3E',
} as const;

export const Gradients = {
  primary: ['#7C3AED', '#4F46E5'] as const,
  purpleBlue: ['#9333EA', '#2563EB'] as const,
  cardGlow: ['rgba(139, 92, 246, 0.22)', 'rgba(59, 130, 246, 0.08)'] as const,
  heroBottom: ['rgba(6, 5, 11, 0)', 'rgba(6, 5, 11, 0.55)', 'rgba(6, 5, 11, 0.96)', '#06050B'] as const,
  heroTop: ['rgba(6, 5, 11, 0.65)', 'rgba(6, 5, 11, 0)'] as const,
  posterBottom: ['rgba(6, 5, 11, 0)', 'rgba(6, 5, 11, 0.85)'] as const,
  surfaceSubtle: ['#171429', '#0E0C1A'] as const,
  profileHeader: ['#1E1340', '#10152F', '#06050B'] as const,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const Typography = {
  hero: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800' as const,
    letterSpacing: -0.5,
  },
  h1: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800' as const,
    letterSpacing: -0.4,
  },
  h2: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700' as const,
    letterSpacing: -0.2,
  },
  h3: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700' as const,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '400' as const,
  },
  bodyMedium: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600' as const,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as const,
  },
  micro: {
    fontSize: 10.5,
    lineHeight: 14,
    fontWeight: '700' as const,
    letterSpacing: 0.3,
  },
} as const;

export const Shadows = {
  glow: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 14,
    elevation: 8,
  },
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  subtle: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
} as const;
