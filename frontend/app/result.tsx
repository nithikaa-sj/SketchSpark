import { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Modal,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { theme } from '@/src/theme';
import { saveIdea, getSavedIdeas, GenMode } from '@/src/storage/ideas';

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
  image_base64?: string;
  image_mime?: string;
  style?: string;
};

const GRADIENT_BY_MOOD: Record<string, [string, string]> = {
  Calm: ['#2B0F4D', '#5A1E96'],
  Dark: ['#0F0C15', '#3B1259'],
  Happy: ['#FFB703', '#9D4EDD'],
  Aesthetic: ['#B882FC', '#FFB703'],
  Emotional: ['#7B2CBF', '#FF4B4B'],
  Rainy: ['#1A2A3A', '#3B4F66'],
  Dreamy: ['#5A1E96', '#B882FC'],
  Vintage: ['#5C3A1A', '#A06B2E'],
  Magical: ['#3B1259', '#FFB703'],
  Romantic: ['#7B2CBF', '#FFB703'],
  Dramatic: ['#0F0C15', '#FF4B4B'],
};

export default function Result() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    idea?: string;
    difficulty?: string;
    category?: string;
    mood?: string;
    mode?: GenMode;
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

  const wantsImage =
    (params.mode || (initialIdea?.image_base64 ? 'image' : 'text')) === 'image';

  const [idea, setIdea] = useState<Idea | null>(initialIdea);
  const [regenerating, setRegenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [downloadToast, setDownloadToast] = useState<string | null>(null);

  const gradient = GRADIENT_BY_MOOD[idea?.mood || 'Calm'] || GRADIENT_BY_MOOD.Calm;
  const imageUri = idea?.image_base64
    ? `data:${idea.image_mime || 'image/png'};base64,${idea.image_base64}`
    : null;

  const fetchImage = async (target: Idea) => {
    setImageLoading(true);
    setImageError(null);
    try {
      const res = await fetch(
        `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/generate-image`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: target.title,
            description: target.description,
            difficulty: target.difficulty,
            category: target.category,
            mood: target.mood,
            style: (params.style as string) || 'Pencil Sketch',
          }),
        }
      );
      if (!res.ok) throw new Error(`Image request failed (${res.status})`);
      const data = await res.json();
      setIdea((curr) =>
        curr && curr.id === target.id
          ? {
              ...curr,
              image_base64: data.image_base64,
              image_mime: data.mime_type,
              style: (params.style as string) || 'Pencil Sketch',
            }
          : curr
      );
    } catch (e: any) {
      setImageError(e?.message || 'Could not create reference image.');
    } finally {
      setImageLoading(false);
    }
  };

  // Auto-fetch image if in image mode and not yet present
  useEffect(() => {
    if (wantsImage && idea && !idea.image_base64 && !imageLoading && !imageError) {
      fetchImage(idea);
    }
     
  }, [idea?.id, wantsImage]);

  const showToast = (msg: string) => {
    setDownloadToast(msg);
    setTimeout(() => setDownloadToast(null), 2200);
  };

  const writeImageToFile = async (): Promise<string | null> => {
    if (!idea?.image_base64) return null;
    const ext = (idea.image_mime || 'image/png').includes('jpeg') ? 'jpg' : 'png';
    const path = `${FileSystem.cacheDirectory}sketchspark-${idea.id}.${ext}`;
    await FileSystem.writeAsStringAsync(path, idea.image_base64, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return path;
  };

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

  const handleDownload = async () => {
    if (!idea?.image_base64) return;
    if (Platform.OS === 'web') {
      // Web fallback: download via anchor
      try {
        const link = document.createElement('a');
        link.href = `data:${idea.image_mime || 'image/png'};base64,${idea.image_base64}`;
        link.download = `sketchspark-${idea.id}.${
          (idea.image_mime || 'image/png').includes('jpeg') ? 'jpg' : 'png'
        }`;
        link.click();
        showToast('Image downloaded');
      } catch {
        showToast('Download failed');
      }
      return;
    }
    try {
      const perm = await MediaLibrary.requestPermissionsAsync();
      if (!perm.granted) {
        if (!perm.canAskAgain) {
          showToast('Enable Photos permission in Settings');
        } else {
          showToast('Photos permission denied');
        }
        return;
      }
      const path = await writeImageToFile();
      if (!path) return;
      await MediaLibrary.saveToLibraryAsync(path);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      showToast('Saved to Photos');
    } catch (e: any) {
      showToast(e?.message || 'Could not save image');
    }
  };

  const handleShare = async () => {
    if (!idea?.image_base64) return;
    if (Platform.OS === 'web') {
      showToast('Share is only available on device');
      return;
    }
    try {
      const path = await writeImageToFile();
      if (!path) return;
      const available = await Sharing.isAvailableAsync();
      if (!available) {
        showToast('Sharing unavailable');
        return;
      }
      await Sharing.shareAsync(path, { mimeType: idea.image_mime || 'image/png' });
    } catch (e: any) {
      showToast(e?.message || 'Could not share image');
    }
  };

  const handleRegenerate = async () => {
    setErrorMsg(null);
    setImageError(null);
    setRegenerating(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const res = await fetch(
        `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/generate-idea`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            difficulty: params.difficulty,
            category: params.category,
            mood: params.mood,
          }),
        }
      );
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const data: Idea = await res.json();
      setIdea(data);
      setSaved(false);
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
      <SafeAreaView edges={['top']} style={styles.topBar}>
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

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Reference Image */}
        {wantsImage && (
          <View style={styles.imageWrap}>
            <View style={styles.imageGlow} />
            <Pressable
              onPress={() => imageUri && setZoomOpen(true)}
              style={styles.imageCard}
              testID="reference-image-card"
            >
              {imageUri ? (
                <Image
                  source={{ uri: imageUri }}
                  style={styles.image}
                  contentFit="cover"
                  transition={300}
                />
              ) : (
                <LinearGradient colors={gradient} style={StyleSheet.absoluteFill} />
              )}
              {imageLoading && (
                <View style={styles.imageOverlay}>
                  <View style={styles.loaderPulse}>
                    <Ionicons name="sparkles" size={28} color={theme.color.brandSecondary} />
                  </View>
                  <ActivityIndicator color={theme.color.brandPrimary} />
                  <Text style={styles.loaderTitle}>Creating your artistic inspiration…</Text>
                  <Text style={styles.loaderSubtitle}>
                    {(params.style as string) || idea.style || 'Pencil Sketch'} reference, ~10s
                  </Text>
                </View>
              )}
              {!imageLoading && !imageUri && imageError ? (
                <View style={styles.imageOverlay}>
                  <Ionicons name="image-outline" size={32} color={theme.color.error} />
                  <Text style={[styles.loaderTitle, { color: theme.color.error }]}>
                    Image failed
                  </Text>
                  <Pressable
                    onPress={() => fetchImage(idea)}
                    style={styles.retryBtn}
                    testID="image-retry-button"
                  >
                    <Ionicons name="refresh" size={14} color={theme.color.onBrandPrimary} />
                    <Text style={styles.retryText}>Retry</Text>
                  </Pressable>
                </View>
              ) : null}
              {imageUri && !imageLoading ? (
                <View style={styles.zoomHint}>
                  <Ionicons name="expand" size={12} color={theme.color.onSurface} />
                  <Text style={styles.zoomHintText}>Tap to zoom</Text>
                </View>
              ) : null}
            </Pressable>
            {imageUri && !imageLoading ? (
              <View style={styles.imageActions}>
                <Pressable
                  onPress={handleDownload}
                  style={styles.imageActionBtn}
                  testID="download-image-button"
                >
                  <Ionicons name="download-outline" size={16} color={theme.color.onSurface} />
                  <Text style={styles.imageActionText}>Download</Text>
                </Pressable>
                <Pressable
                  onPress={handleShare}
                  style={styles.imageActionBtn}
                  testID="share-image-button"
                >
                  <Ionicons name="share-outline" size={16} color={theme.color.onSurface} />
                  <Text style={styles.imageActionText}>Share</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        )}

        <View style={styles.titleBlock}>
          <View style={styles.tagRow}>
            <Tag label={idea.category} />
            <Tag label={idea.mood} />
            {idea.style ? <Tag label={idea.style} /> : null}
          </View>
          <Text style={styles.title} testID="result-title">
            {idea.title}
          </Text>
        </View>

        {/* Pill stats */}
        <View style={styles.statsRow}>
          <Stat
            icon={<Ionicons name="time-outline" size={16} color={theme.color.brandPrimary} />}
            label="Time"
            value={idea.estimated_time}
          />
          <Stat
            icon={
              <MaterialCommunityIcons name="trophy-outline" size={16} color={theme.color.brandPrimary} />
            }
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

      {downloadToast ? (
        <View style={styles.toast} testID="result-toast" pointerEvents="none">
          <Ionicons name="checkmark-circle" size={16} color={theme.color.success} />
          <Text style={styles.toastText}>{downloadToast}</Text>
        </View>
      ) : null}

      {regenerating ? (
        <View style={styles.regenOverlay} pointerEvents="none">
          <ActivityIndicator color={theme.color.brandSecondary} size="large" />
          <Text style={styles.regenText}>Generating new idea…</Text>
        </View>
      ) : null}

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

      {/* Zoom Modal */}
      <Modal
        visible={zoomOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setZoomOpen(false)}
      >
        <View style={styles.zoomRoot} testID="zoom-modal">
          <SafeAreaView edges={['top']} style={styles.zoomTopBar}>
            <Pressable
              onPress={() => setZoomOpen(false)}
              style={styles.iconBtn}
              hitSlop={12}
              testID="zoom-close-button"
            >
              <Ionicons name="close" size={22} color={theme.color.onSurface} />
            </Pressable>
            <Text style={styles.zoomTitle} numberOfLines={1}>{idea.title}</Text>
            <View style={{ width: 40 }} />
          </SafeAreaView>
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              style={styles.zoomImage}
              contentFit="contain"
            />
          ) : null}
          <SafeAreaView edges={['bottom']} style={styles.zoomActions}>
            <Pressable
              onPress={handleDownload}
              style={styles.zoomActionBtn}
              testID="zoom-download-button"
            >
              <Ionicons name="download-outline" size={18} color={theme.color.onSurface} />
              <Text style={styles.zoomActionText}>Save to Photos</Text>
            </Pressable>
            <Pressable
              onPress={handleShare}
              style={styles.zoomActionBtn}
              testID="zoom-share-button"
            >
              <Ionicons name="share-outline" size={18} color={theme.color.onSurface} />
              <Text style={styles.zoomActionText}>Share</Text>
            </Pressable>
          </SafeAreaView>
        </View>
      </Modal>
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
      <Text style={styles.statValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.color.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.color.border,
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
  scroll: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.sm,
  },
  imageWrap: {
    marginBottom: theme.spacing.xl,
  },
  imageGlow: {
    position: 'absolute',
    top: -8,
    left: -8,
    right: -8,
    bottom: 56,
    borderRadius: 28,
    backgroundColor: theme.color.brandPrimary,
    opacity: 0.18,
  },
  imageCard: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: theme.color.borderStrong,
    backgroundColor: theme.color.surfaceSecondary,
  },
  image: { width: '100%', height: '100%' },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,12,21,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xl,
  },
  loaderPulse: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.color.brandTertiary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  loaderTitle: {
    color: theme.color.onSurface,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  loaderSubtitle: {
    color: theme.color.onSurfaceTertiary,
    fontSize: 12,
  },
  retryBtn: {
    marginTop: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.color.brandPrimary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
  },
  retryText: {
    color: theme.color.onBrandPrimary,
    fontWeight: '700',
    fontSize: 12,
  },
  zoomHint: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15,12,21,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
  },
  zoomHintText: {
    color: theme.color.onSurface,
    fontSize: 10,
    fontWeight: '700',
  },
  imageActions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginTop: theme.spacing.md,
  },
  imageActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: theme.color.surfaceSecondary,
    borderColor: theme.color.border,
    borderWidth: 1,
    paddingVertical: 12,
    borderRadius: theme.radius.pill,
  },
  imageActionText: {
    color: theme.color.onSurface,
    fontWeight: '700',
    fontSize: 13,
  },
  titleBlock: { marginBottom: theme.spacing.lg },
  tagRow: { flexDirection: 'row', gap: 8, marginBottom: theme.spacing.md },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: theme.color.surfaceTertiary,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.color.borderStrong,
  },
  tagText: {
    color: theme.color.onSurface,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  title: {
    color: theme.color.onSurface,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
    lineHeight: 34,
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
  statValue: { color: theme.color.onSurface, fontSize: 14, fontWeight: '800' },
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
  toast: {
    position: 'absolute',
    bottom: 130,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.color.surfaceTertiary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.color.borderStrong,
  },
  toastText: {
    color: theme.color.onSurface,
    fontWeight: '700',
    fontSize: 13,
  },
  regenOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,12,21,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.md,
  },
  regenText: { color: theme.color.onSurface, fontWeight: '700' },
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
  zoomRoot: {
    flex: 1,
    backgroundColor: 'rgba(5,3,10,0.97)',
  },
  zoomTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
  },
  zoomTitle: {
    color: theme.color.onSurface,
    fontWeight: '700',
    fontSize: 15,
    flex: 1,
    textAlign: 'center',
    paddingHorizontal: theme.spacing.md,
  },
  zoomImage: { flex: 1, width: '100%' },
  zoomActions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.xl,
    paddingBottom: theme.spacing.md,
  },
  zoomActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.color.surfaceSecondary,
    borderColor: theme.color.borderStrong,
    borderWidth: 1,
    paddingVertical: 14,
    borderRadius: theme.radius.pill,
  },
  zoomActionText: {
    color: theme.color.onSurface,
    fontWeight: '700',
    fontSize: 13,
  },
});
