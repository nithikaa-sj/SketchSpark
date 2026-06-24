export const theme = {
  color: {
    surface: '#0F0C15',
    onSurface: '#F8F7FA',
    surfaceSecondary: '#1C1726',
    onSurfaceSecondary: '#E1DFE6',
    surfaceTertiary: '#292138',
    onSurfaceTertiary: '#C9C4D6',
    brand: '#9D4EDD',
    brandPrimary: '#B882FC',
    onBrandPrimary: '#1A0A26',
    brandSecondary: '#FFB703',
    onBrandSecondary: '#332400',
    brandTertiary: '#4A2375',
    onBrandTertiary: '#E2C2FF',
    success: '#58CC02',
    error: '#FF4B4B',
    border: '#292138',
    borderStrong: '#7B2CBF',
    divider: '#1C1726',
    muted: '#8B7FA0',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
    xxxl: 48,
  },
  radius: {
    sm: 6,
    md: 12,
    lg: 20,
    pill: 999,
  },
  font: {
    display: 'System',
    text: 'System',
  },
};

export const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'] as const;
export const CATEGORIES = ['Portrait', 'Nature', 'Animals', 'Anime', 'Objects', 'Fantasy'] as const;
export const MOODS = [
  'Calm',
  'Dark',
  'Happy',
  'Aesthetic',
  'Emotional',
  'Rainy',
  'Dreamy',
  'Vintage',
  'Magical',
  'Romantic',
  'Dramatic',
] as const;
export const STYLES = [
  'Pencil Sketch',
  'Charcoal Drawing',
  'Watercolor Painting',
  'Oil Painting',
  'Ink Drawing',
] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];
export type Category = (typeof CATEGORIES)[number];
export type Mood = (typeof MOODS)[number];
export type Style = (typeof STYLES)[number];
