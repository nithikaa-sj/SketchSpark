import { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '@/src/theme';
import { deleteIdea, getSavedIdeas, SavedIdea } from '@/src/storage/ideas';

const { width: SCREEN_W } = Dimensions.get('window');
const COL_GAP = 12;
const COL_W = (SCREEN_W - 24 * 2 - COL_GAP) / 2;

const CARD_GRADIENTS: [string, string][] = [
  ['#5A1E96', '#9D4EDD'],
  ['#7B2CBF', '#B882FC'],
  ['#3B1259', '#7B2CBF'],
  ['#2B0F4D', '#5A1E96'],
];

export default function Saved() {
  const router = useRouter();
  const [ideas, setIdeas] = useState<SavedIdea[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    const list = await getSavedIdeas();
    setIdeas(list);
    setLoaded(true);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const handleDelete = async (id: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    const updated = await deleteIdea(id);
    setIdeas(updated);
  };

  const left = ideas.filter((_, i) => i % 2 === 0);
  const right = ideas.filter((_, i) => i % 2 === 1);

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>Your Sketchbook</Text>
            <Text style={styles.title}>Saved Ideas</Text>
          </View>
          <View style={styles.countPill}>
            <Text style={styles.countText}>{ideas.length}</Text>
          </View>
        </View>

        {loaded && ideas.length === 0 ? (
          <View style={styles.empty} testID="saved-empty">
            <View style={styles.emptyIcon}>
              <MaterialCommunityIcons name="notebook-outline" size={56} color={theme.color.brandPrimary} />
            </View>
            <Text style={styles.emptyTitle}>No saved ideas yet</Text>
            <Text style={styles.emptySubtitle}>
              Generate an idea and tap Save to start your personal sketchbook.
            </Text>
            <Pressable
              style={styles.emptyCta}
              onPress={() => router.push('/(tabs)')}
              testID="saved-empty-cta"
            >
              <Ionicons name="sparkles" size={18} color={theme.color.onBrandPrimary} />
              <Text style={styles.emptyCtaText}>Generate one</Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.masonry}>
              <View style={styles.col}>
                {left.map((idea, idx) => (
                  <Card
                    key={idea.id}
                    idea={idea}
                    gradient={CARD_GRADIENTS[idx % CARD_GRADIENTS.length]}
                    onDelete={handleDelete}
                    onOpen={() =>
                      router.push({
                        pathname: '/result',
                        params: {
                          idea: JSON.stringify(idea),
                          difficulty: idea.difficulty,
                          category: idea.category,
                          mood: idea.mood,
                          style: idea.style || 'Pencil Sketch',
                          mode: idea.image_base64 ? 'image' : 'text',
                          fromSaved: '1',
                        },
                      })
                    }
                    tall={idx % 3 === 0}
                  />
                ))}
              </View>
              <View style={styles.col}>
                {right.map((idea, idx) => (
                  <Card
                    key={idea.id}
                    idea={idea}
                    gradient={CARD_GRADIENTS[(idx + 2) % CARD_GRADIENTS.length]}
                    onDelete={handleDelete}
                    onOpen={() =>
                      router.push({
                        pathname: '/result',
                        params: {
                          idea: JSON.stringify(idea),
                          difficulty: idea.difficulty,
                          category: idea.category,
                          mood: idea.mood,
                          style: idea.style || 'Pencil Sketch',
                          mode: idea.image_base64 ? 'image' : 'text',
                          fromSaved: '1',
                        },
                      })
                    }
                    tall={idx % 3 === 1}
                  />
                ))}
              </View>
            </View>
            <View style={{ height: 120 }} />
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

function Card({
  idea,
  gradient,
  onDelete,
  onOpen,
  tall,
}: {
  idea: SavedIdea;
  gradient: [string, string];
  onDelete: (id: string) => void;
  onOpen: () => void;
  tall: boolean;
}) {
  const imageUri = idea.image_base64
    ? `data:${idea.image_mime || 'image/png'};base64,${idea.image_base64}`
    : null;
  return (
    <Pressable
      onPress={onOpen}
      style={({ pressed }) => [
        styles.card,
        { height: tall ? 240 : 190 },
        pressed && { transform: [{ scale: 0.98 }] },
      ]}
      testID={`saved-card-${idea.id}`}
    >
      {imageUri ? (
        <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      <LinearGradient
        colors={['rgba(15,12,21,0.1)', 'rgba(15,12,21,0.85)']}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.cardContent}>
        <View style={styles.cardTopRow}>
          <View style={styles.cardBadge}>
            <Text style={styles.cardBadgeText}>{idea.category}</Text>
          </View>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onDelete(idea.id);
            }}
            hitSlop={10}
            style={styles.deleteBtn}
            testID={`saved-delete-${idea.id}`}
          >
            <Ionicons name="trash" size={14} color={theme.color.onSurface} />
          </Pressable>
        </View>
        <View style={{ flex: 1 }} />
        <Text style={styles.cardTitle} numberOfLines={3}>
          {idea.title}
        </Text>
        <View style={styles.cardMetaRow}>
          <Ionicons name="time-outline" size={12} color={theme.color.onSurfaceTertiary} />
          <Text style={styles.cardMeta}>{idea.estimated_time}</Text>
          <View style={styles.dotSep} />
          <Text style={styles.cardMeta}>{idea.difficulty}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  header: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  eyebrow: {
    color: theme.color.brandPrimary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  title: {
    color: theme.color.onSurface,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  countPill: {
    backgroundColor: theme.color.brandSecondary,
    height: 32,
    minWidth: 40,
    paddingHorizontal: 12,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    color: theme.color.onBrandSecondary,
    fontWeight: '800',
    fontSize: 14,
  },
  scroll: { paddingHorizontal: theme.spacing.xl, paddingTop: theme.spacing.sm },
  masonry: { flexDirection: 'row', gap: COL_GAP },
  col: { flex: 1, gap: COL_GAP },
  card: {
    width: COL_W,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.color.borderStrong,
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,12,21,0.35)',
  },
  cardContent: {
    flex: 1,
    padding: theme.spacing.md,
  },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between' },
  cardBadge: {
    backgroundColor: 'rgba(15,12,21,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
  },
  cardBadgeText: {
    color: theme.color.onSurface,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  deleteBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(15,12,21,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    color: theme.color.onSurface,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 19,
    marginBottom: 6,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardMeta: {
    color: theme.color.onSurfaceTertiary,
    fontSize: 11,
    fontWeight: '600',
  },
  dotSep: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: theme.color.muted,
    marginHorizontal: 4,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xxl,
    paddingBottom: 80,
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: theme.color.surfaceSecondary,
    borderWidth: 1.5,
    borderColor: theme.color.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.xl,
  },
  emptyTitle: {
    color: theme.color.onSurface,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: theme.spacing.sm,
  },
  emptySubtitle: {
    color: theme.color.onSurfaceTertiary,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: theme.spacing.xl,
  },
  emptyCta: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: theme.color.brandPrimary,
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: 14,
    borderRadius: theme.radius.pill,
  },
  emptyCtaText: {
    color: theme.color.onBrandPrimary,
    fontWeight: '800',
    fontSize: 14,
  },
});
