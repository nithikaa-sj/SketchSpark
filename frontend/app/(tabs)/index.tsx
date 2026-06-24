import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  theme,
  DIFFICULTIES,
  CATEGORIES,
  MOODS,
  STYLES,
  Difficulty,
  Category,
  Mood,
  Style,
} from '@/src/theme';
import { getGenMode, setGenMode, getStyle, setStyle, GenMode } from '@/src/storage/ideas';

const CATEGORY_ICON: Record<Category, keyof typeof Ionicons.glyphMap> = {
  Portrait: 'person',
  Nature: 'leaf',
  Animals: 'paw',
  Anime: 'star',
  Objects: 'cube',
  Fantasy: 'planet',
};

const MOOD_EMOJI: Record<Mood, string> = {
  Calm: '🌙',
  Dark: '🌑',
  Happy: '☀️',
  Aesthetic: '✨',
  Emotional: '💭',
  Rainy: '🌧️',
  Dreamy: '☁️',
  Vintage: '📜',
  Magical: '🪄',
  Romantic: '🌹',
  Dramatic: '🎭',
};

const STYLE_ICON: Record<Style, keyof typeof MaterialCommunityIcons.glyphMap> = {
  'Pencil Sketch': 'pencil-outline',
  'Charcoal Drawing': 'gesture',
  'Watercolor Painting': 'palette-outline',
  'Oil Painting': 'brush',
  'Ink Drawing': 'fountain-pen-tip',
};

export default function Home() {
  const router = useRouter();
  const [difficulty, setDifficulty] = useState<Difficulty>('Beginner');
  const [category, setCategory] = useState<Category>('Portrait');
  const [mood, setMood] = useState<Mood>('Calm');
  const [style, setStyleState] = useState<Style>('Pencil Sketch');
  const [mode, setMode] = useState<GenMode>('image');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getGenMode().then(setMode);
    getStyle().then((s) => setStyleState(s as Style));
  }, []);

  const handleModeChange = (next: GenMode) => {
    Haptics.selectionAsync().catch(() => {});
    setMode(next);
    setGenMode(next);
  };

  const handleStyleChange = (next: Style) => {
    Haptics.selectionAsync().catch(() => {});
    setStyleState(next);
    setStyle(next);
  };

  const handleGenerate = async () => {
    setError(null);
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const url = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/generate-idea`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ difficulty, category, mood }),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `Request failed (${res.status})`);
      }
      const data = await res.json();
      router.push({
        pathname: '/result',
        params: {
          idea: JSON.stringify(data),
          difficulty,
          category,
          mood,
          mode,
          style,
        },
      });
    } catch (e: any) {
      setError(e?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['#1C0A33', theme.color.surface]}
        style={styles.bgGradient}
      />
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.greeting}>Hey artist</Text>
              <Text style={styles.h1}>What shall we{'\n'}sketch today?</Text>
            </View>
            <View style={styles.sparkBadge}>
              <Ionicons name="sparkles" size={22} color={theme.color.onBrandSecondary} />
            </View>
          </View>

          {/* Mode Toggle */}
          <View style={styles.modeToggle} testID="mode-toggle">
            <Pressable
              onPress={() => handleModeChange('text')}
              style={[styles.modeOption, mode === 'text' && styles.modeOptionActive]}
              testID="mode-text-only"
            >
              <Ionicons
                name="document-text-outline"
                size={16}
                color={mode === 'text' ? theme.color.onBrandPrimary : theme.color.onSurfaceTertiary}
              />
              <Text style={[styles.modeText, mode === 'text' && styles.modeTextActive]}>
                Text only
              </Text>
            </Pressable>
            <Pressable
              onPress={() => handleModeChange('image')}
              style={[styles.modeOption, mode === 'image' && styles.modeOptionActive]}
              testID="mode-with-image"
            >
              <Ionicons
                name="image-outline"
                size={16}
                color={mode === 'image' ? theme.color.onBrandPrimary : theme.color.onSurfaceTertiary}
              />
              <Text style={[styles.modeText, mode === 'image' && styles.modeTextActive]}>
                Text + reference
              </Text>
            </Pressable>
          </View>

          {/* Difficulty */}
          <Text style={styles.sectionTitle}>Difficulty</Text>
          <View style={styles.difficultyRow}>
            {DIFFICULTIES.map((d) => {
              const active = d === difficulty;
              return (
                <Pressable
                  key={d}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setDifficulty(d);
                  }}
                  style={[styles.diffCard, active && styles.diffCardActive]}
                  testID={`difficulty-${d.toLowerCase()}`}
                >
                  <MaterialCommunityIcons
                    name={
                      d === 'Beginner' ? 'numeric-1-circle' : d === 'Intermediate' ? 'numeric-2-circle' : 'numeric-3-circle'
                    }
                    size={22}
                    color={active ? theme.color.onBrandPrimary : theme.color.brandPrimary}
                  />
                  <Text style={[styles.diffText, active && styles.diffTextActive]}>{d}</Text>
                </Pressable>
              );
            })}
          </View>

          {/* Category */}
          <Text style={styles.sectionTitle}>Category</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {CATEGORIES.map((c) => {
              const active = c === category;
              return (
                <Pressable
                  key={c}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setCategory(c);
                  }}
                  style={[styles.chip, active && styles.chipActive]}
                  testID={`category-${c.toLowerCase()}`}
                >
                  <Ionicons
                    name={CATEGORY_ICON[c]}
                    size={16}
                    color={active ? theme.color.onBrandPrimary : theme.color.onSurfaceSecondary}
                  />
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Mood */}
          <Text style={styles.sectionTitle}>Mood</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {MOODS.map((m) => {
              const active = m === mood;
              return (
                <Pressable
                  key={m}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setMood(m);
                  }}
                  style={[styles.chip, styles.moodChip, active && styles.chipActive]}
                  testID={`mood-${m.toLowerCase()}`}
                >
                  <Text style={styles.moodEmoji}>{MOOD_EMOJI[m]}</Text>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{m}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Reference Style — only shown when image mode */}
          {mode === 'image' ? (
            <>
              <Text style={styles.sectionTitle}>Reference Style</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsRow}
                testID="style-row"
              >
                {STYLES.map((s) => {
                  const active = s === style;
                  return (
                    <Pressable
                      key={s}
                      onPress={() => handleStyleChange(s)}
                      style={[styles.chip, styles.styleChip, active && styles.chipActive]}
                      testID={`style-${s.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <MaterialCommunityIcons
                        name={STYLE_ICON[s]}
                        size={16}
                        color={active ? theme.color.onBrandPrimary : theme.color.onSurfaceSecondary}
                      />
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{s}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </>
          ) : null}

          <View style={styles.summary}>
            <Feather name="info" size={14} color={theme.color.muted} />
            <Text style={styles.summaryText} testID="home-summary">
              {difficulty} · {category} · {mood}
              {mode === 'image' ? ` · ${style}` : ''}
            </Text>
          </View>

          {error ? (
            <View style={styles.errorBox} testID="home-error">
              <Ionicons name="alert-circle" size={18} color={theme.color.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={{ height: 140 }} />
        </ScrollView>

        <View style={styles.ctaWrap} pointerEvents="box-none">
          <LinearGradient
            colors={['transparent', theme.color.surface]}
            style={styles.ctaScrim}
            pointerEvents="none"
          />
          <Pressable
            onPress={handleGenerate}
            disabled={loading}
            style={({ pressed }) => [
              styles.cta,
              pressed && { opacity: 0.85 },
              loading && { opacity: 0.7 },
            ]}
            testID="generate-idea-button"
          >
            {loading ? (
              <ActivityIndicator color={theme.color.onBrandPrimary} />
            ) : (
              <>
                <Ionicons name="sparkles" size={20} color={theme.color.onBrandPrimary} />
                <Text style={styles.ctaText}>
                  {mode === 'image' ? 'Generate Idea + Reference' : 'Generate Idea'}
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  bgGradient: { position: 'absolute', top: 0, left: 0, right: 0, height: 320 },
  scroll: {
    paddingHorizontal: theme.spacing.xl,
    paddingBottom: theme.spacing.xxxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
  },
  greeting: {
    color: theme.color.brandPrimary,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  h1: {
    color: theme.color.onSurface,
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  sparkBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.color.brandSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  sectionTitle: {
    color: theme.color.onSurfaceSecondary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  difficultyRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  diffCard: {
    flex: 1,
    backgroundColor: theme.color.surfaceSecondary,
    borderRadius: theme.radius.lg,
    paddingVertical: theme.spacing.lg,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: theme.color.border,
    gap: 6,
  },
  diffCardActive: {
    backgroundColor: theme.color.brandPrimary,
    borderColor: theme.color.brandPrimary,
  },
  diffText: {
    color: theme.color.onSurfaceSecondary,
    fontWeight: '700',
    fontSize: 13,
  },
  diffTextActive: { color: theme.color.onBrandPrimary },
  chipsRow: {
    gap: theme.spacing.md,
    paddingRight: theme.spacing.xl,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.color.surfaceSecondary,
    borderColor: theme.color.border,
    borderWidth: 1.5,
    paddingHorizontal: theme.spacing.lg,
    height: 44,
    borderRadius: theme.radius.pill,
    flexShrink: 0,
  },
  moodChip: { paddingHorizontal: theme.spacing.md },
  styleChip: { paddingHorizontal: theme.spacing.lg },
  chipActive: {
    backgroundColor: theme.color.brandPrimary,
    borderColor: theme.color.brandPrimary,
  },
  chipText: {
    color: theme.color.onSurfaceSecondary,
    fontWeight: '700',
    fontSize: 14,
  },
  chipTextActive: { color: theme.color.onBrandPrimary },
  moodEmoji: { fontSize: 16 },
  summary: {
    marginTop: theme.spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryText: { color: theme.color.muted, fontSize: 13, fontWeight: '600' },
  errorBox: {
    marginTop: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: 'rgba(255,75,75,0.1)',
    borderColor: theme.color.error,
    borderWidth: 1,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
  },
  errorText: { color: theme.color.error, fontSize: 13, flex: 1 },
  ctaWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 90,
    paddingHorizontal: theme.spacing.xl,
  },
  ctaScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 130,
  },
  cta: {
    backgroundColor: theme.color.brandPrimary,
    borderRadius: theme.radius.pill,
    paddingVertical: 18,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    shadowColor: theme.color.brand,
    shadowOpacity: 0.5,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  ctaText: {
    color: theme.color.onBrandPrimary,
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 0.3,
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: theme.color.surfaceSecondary,
    borderRadius: theme.radius.pill,
    padding: 4,
    borderWidth: 1,
    borderColor: theme.color.border,
    marginBottom: theme.spacing.md,
  },
  modeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: theme.radius.pill,
  },
  modeOptionActive: {
    backgroundColor: theme.color.brandPrimary,
  },
  modeText: {
    color: theme.color.onSurfaceTertiary,
    fontWeight: '700',
    fontSize: 13,
  },
  modeTextActive: {
    color: theme.color.onBrandPrimary,
  },
});
