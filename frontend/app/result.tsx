import { useMemo, useState } from 'react';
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '@/src/theme';
import { saveIdea, getSavedIdeas } from '@/src/storage/ideas';

type Idea = {
  id: string;
  title: string;
  description: string;
  materials: string[];
  estimated_time: string;
  difficulty: string;
  category: string;
  mood: string;
  created_at: string;
};

const GRADIENT_BY_MOOD: Record<string, [string, string]> = {
  Calm: ['#2B0F4D', '#5A1E96'],
  Dark: ['#0F0C15', '#3B1259'],
  Happy: ['#FFB703', '#9D4EDD'],
  Aesthetic: ['#B882FC', '#FFB703'],
  Emotional: ['#7B2CBF', '#FF4B4B'],
};

export default function Result() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    idea?: string;
    difficulty?: string;
    category?: string;
    mood?: string;
    fromSaved?: string;
  }>();

  const initialIdea = useMemo<Idea | null>(() => {
    if (!params.idea) return null;
    try {
      return JSON.parse(params.idea as string);
    } catch {
      return null;
    }
  }, [params.idea]);

  const [idea, setIdea] = useState<Idea | null>(initialIdea);
  const [regenerating, setRegenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const gradient = GRADIENT_BY_MOOD[idea?.mood || 'Calm'] || GRADIENT_BY_MOOD.Calm;

  const handleSave = async () => {
    if (!idea || saved) return;
    setSaving(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      await saveIdea(idea);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerate = async () => {
    setErrorMsg(null);
    setRegenerating(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const url = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/generate-idea`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          difficulty: params.difficulty,
          category: params.category,
          mood: params.mood,
        }),
      });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const data: Idea = await res.json();
      setIdea(data);
      // Check if this new id is already saved (unlikely, fresh uuid)
      const all = await getSavedIdeas();
      setSaved(all.some((x) => x.id === data.id));
    } catch (e: any) {
      setErrorMsg(e?.message || 'Could not generate another idea.');
    } finally {
      setRegenerating(false);
    }
  };

  if (!idea) {
    return (
      <View style={[styles.root, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: theme.color.onSurface }}>No idea data.</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* Hero */}
      <View style={styles.hero}>
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={['transparent', 'rgba(15,12,21,0.5)', theme.color.surface]}
          style={StyleSheet.absoluteFill}
        />
        <SafeAreaView edges={['top']} style={styles.heroTop}>
          <Pressable
            onPress={() => router.back()}
            style={styles.iconBtn}
            hitSlop={10}
            testID="result-back-button"
          >
            <Ionicons name="chevron-back" size={22} color={theme.color.onSurface} />
          </Pressable>
          <View style={styles.heroBadge}>
            <Ionicons name="sparkles" size={14} color={theme.color.onBrandSecondary} />
            <Text style={styles.heroBadgeText}>AI sketch idea</Text>
          </View>
        </SafeAreaView>

        <View style={styles.heroBottom}>
          <View style={styles.tagRow}>
            <Tag label={idea.category} />
            <Tag label={idea.mood} />
          </View>
          <Text style={styles.heroTitle} testID="result-title">
            {idea.title}
          </Text>
        </View>

        {regenerating ? (
          <View style={styles.heroLoader}>
            <ActivityIndicator color={theme.color.brandSecondary} size="large" />
            <Text style={styles.heroLoaderText}>Generating new idea…</Text>
          </View>
        ) : null}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Pill stats */}
        <View style={styles.statsRow}>
          <Stat
            icon={<Ionicons name="time-outline" size={16} color={theme.color.brandPrimary} />}
            label="Time"
            value={idea.estimated_time}
          />
          <Stat
            icon={<MaterialCommunityIcons name="trophy-outline" size={16} color={theme.color.brandPrimary} />}
            label="Level"
            value={idea.difficulty}
          />
          <Stat
            icon={<Feather name="package" size={16} color={theme.color.brandPrimary} />}
            label="Items"
            value={`${idea.materials.length}`}
          />
        </View>

        {/* Description */}
        <Text style={styles.sectionLabel}>The Brief</Text>
        <Text style={styles.description} testID="result-description">
          {idea.description}
        </Text>

        {/* Materials */}
        <Text style={styles.sectionLabel}>Materials needed</Text>
        <View style={styles.materialsList}>
          {idea.materials.map((m, i) => (
            <View key={`${m}-${i}`} style={styles.materialItem} testID={`material-${i}`}>
              <View style={styles.materialDot}>
                <MaterialCommunityIcons name="pencil" size={14} color={theme.color.onBrandSecondary} />
              </View>
              <Text style={styles.materialText}>{m}</Text>
            </View>
          ))}
        </View>

        {errorMsg ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={theme.color.error} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        <View style={{ height: 140 }} />
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.actions}>
        <LinearGradient
          colors={['transparent', theme.color.surface]}
          pointerEvents="none"
          style={styles.actionsScrim}
        />
        <View style={styles.actionsRow}>
          <Pressable
            onPress={handleSave}
            disabled={saved || saving}
            style={({ pressed }) => [
              styles.saveBtn,
              saved && styles.saveBtnDone,
              (pressed || saving) && { opacity: 0.85 },
            ]}
            testID="save-idea-button"
          >
            {saving ? (
              <ActivityIndicator color={theme.color.onBrandSecondary} />
            ) : (
              <>
                <Ionicons
                  name={saved ? 'checkmark-circle' : 'bookmark'}
                  size={18}
                  color={theme.color.onBrandSecondary}
                />
                <Text style={styles.saveBtnText}>{saved ? 'Saved' : 'Save Idea'}</Text>
              </>
            )}
          </Pressable>
          <Pressable
            onPress={handleRegenerate}
            disabled={regenerating}
            style={({ pressed }) => [
              styles.regenBtn,
              (pressed || regenerating) && { opacity: 0.85 },
            ]}
            testID="generate-again-button"
          >
            {regenerating ? (
              <ActivityIndicator color={theme.color.onBrandPrimary} />
            ) : (
              <>
                <Ionicons name="sparkles" size={18} color={theme.color.onBrandPrimary} />
                <Text style={styles.regenBtnText}>Generate Again</Text>
              </>
            )}
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

function Tag({ label }: { label: string }) {
  return (
    <View style={styles.tag}>
      <Text style={styles.tagText}>{label}</Text>
    </View>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <View style={styles.statIcon}>{icon}</View>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  hero: {
    height: 340,
    width: '100%',
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(15,12,21,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.color.brandSecondary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
  },
  heroBadgeText: {
    color: theme.color.onBrandSecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  heroBottom: {
    position: 'absolute',
    bottom: theme.spacing.xl,
    left: theme.spacing.xl,
    right: theme.spacing.xl,
  },
  tagRow: { flexDirection: 'row', gap: 8, marginBottom: theme.spacing.md },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: 'rgba(15,12,21,0.55)',
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(184,130,252,0.4)',
  },
  tagText: {
    color: theme.color.onSurface,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  heroTitle: {
    color: theme.color.onSurface,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.6,
    lineHeight: 36,
  },
  heroLoader: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,12,21,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.md,
  },
  heroLoaderText: {
    color: theme.color.onSurface,
    fontWeight: '700',
    fontSize: 14,
  },
  scroll: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.xl,
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.xl,
  },
  stat: {
    flex: 1,
    backgroundColor: theme.color.surfaceSecondary,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.color.border,
  },
  statIcon: { marginBottom: 6 },
  statLabel: {
    color: theme.color.muted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  statValue: {
    color: theme.color.onSurface,
    fontSize: 14,
    fontWeight: '800',
  },
  sectionLabel: {
    color: theme.color.brandPrimary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: theme.spacing.md,
    marginTop: theme.spacing.md,
  },
  description: {
    color: theme.color.onSurfaceSecondary,
    fontSize: 15,
    lineHeight: 23,
    marginBottom: theme.spacing.xl,
  },
  materialsList: { gap: theme.spacing.sm },
  materialItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: theme.color.surfaceSecondary,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.color.border,
  },
  materialDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.color.brandSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  materialText: {
    color: theme.color.onSurface,
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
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
  actions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: theme.spacing.xl,
  },
  actionsScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 110,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.md,
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.color.brandSecondary,
    paddingVertical: 16,
    borderRadius: theme.radius.pill,
  },
  saveBtnDone: { opacity: 0.85 },
  saveBtnText: {
    color: theme.color.onBrandSecondary,
    fontWeight: '800',
    fontSize: 14,
  },
  regenBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.color.brandPrimary,
    paddingVertical: 16,
    borderRadius: theme.radius.pill,
    shadowColor: theme.color.brand,
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  regenBtnText: {
    color: theme.color.onBrandPrimary,
    fontWeight: '800',
    fontSize: 14,
  },
});
