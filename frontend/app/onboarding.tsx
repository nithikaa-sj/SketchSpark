import { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '@/src/theme';
import { markOnboarded } from '@/src/storage/ideas';

const { width: SCREEN_W } = Dimensions.get('window');

const SLIDES = [
  {
    key: 's1',
    title: 'Discover endless\ndrawing ideas',
    subtitle:
      'A fresh stream of sketch inspirations, curated to spark your imagination every day.',
    image: 'https://images.unsplash.com/photo-1516962215378-7fa2e137ae93?auto=format&fit=crop&w=900&q=80',
  },
  {
    key: 's2',
    title: 'AI-powered prompts\nfor every mood',
    subtitle:
      'Pick a category, mood, and skill level. Our AI muse hands you a brief crafted just for you.',
    image: 'https://images.pexels.com/photos/29506612/pexels-photo-29506612.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=900&w=900',
  },
  {
    key: 's3',
    title: 'Save what inspires\nyou most',
    subtitle:
      'Keep favourites in your sketchbook and return whenever creativity calls.',
    image: 'https://images.pexels.com/photos/9665372/pexels-photo-9665372.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=900&w=900',
  },
];

export default function Onboarding() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList>(null);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / SCREEN_W);
    if (i !== index) setIndex(i);
  };

  const handleNext = async () => {
    if (index < SLIDES.length - 1) {
      const next = index + 1;
      setIndex(next);
      listRef.current?.scrollToIndex({ index: next, animated: true });
    } else {
      await markOnboarded();
      router.replace('/(tabs)');
    }
  };

  const handleSkip = async () => {
    await markOnboarded();
    router.replace('/(tabs)');
  };

  return (
    <View style={styles.container} testID="onboarding-screen">
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(s) => s.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        renderItem={({ item }) => (
          <View style={{ width: SCREEN_W }}>
            <View style={styles.heroWrap}>
              <Image source={{ uri: item.image }} style={styles.hero} contentFit="cover" transition={300} />
              <LinearGradient
                colors={['transparent', 'rgba(15,12,21,0.6)', theme.color.surface]}
                style={StyleSheet.absoluteFill}
              />
            </View>
            <View style={styles.textBlock}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.subtitle}>{item.subtitle}</Text>
            </View>
          </View>
        )}
      />

      <SafeAreaView edges={['top']} style={styles.topBar} pointerEvents="box-none">
        <Pressable onPress={handleSkip} hitSlop={12} testID="onboarding-skip">
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </SafeAreaView>

      <SafeAreaView edges={['bottom']} style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === index && styles.dotActive]}
            />
          ))}
        </View>
        <Pressable
          onPress={handleNext}
          style={({ pressed }) => [styles.cta, pressed && { opacity: 0.85 }]}
          testID="onboarding-next-button"
        >
          <Text style={styles.ctaText}>
            {index === SLIDES.length - 1 ? 'Get Started' : 'Next'}
          </Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.color.surface },
  heroWrap: { height: '58%', width: '100%' },
  hero: { width: '100%', height: '100%' },
  textBlock: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.xl,
  },
  title: {
    color: theme.color.onSurface,
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  subtitle: {
    marginTop: theme.spacing.md,
    color: theme.color.onSurfaceTertiary,
    fontSize: 15,
    lineHeight: 22,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    right: theme.spacing.xl,
  },
  skip: {
    color: theme.color.onSurfaceTertiary,
    fontSize: 15,
    fontWeight: '600',
    padding: theme.spacing.md,
  },
  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: theme.spacing.xl,
    paddingBottom: theme.spacing.lg,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginBottom: theme.spacing.lg,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.color.surfaceTertiary,
  },
  dotActive: {
    width: 24,
    backgroundColor: theme.color.brandPrimary,
  },
  cta: {
    backgroundColor: theme.color.brandPrimary,
    borderRadius: theme.radius.pill,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: theme.color.brand,
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  ctaText: {
    color: theme.color.onBrandPrimary,
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 0.2,
  },
});
