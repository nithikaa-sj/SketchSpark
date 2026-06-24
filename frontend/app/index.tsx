import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@/src/theme';
import { isOnboarded } from '@/src/storage/ideas';

export default function Splash() {
  const router = useRouter();
  const sparkScale = useRef(new Animated.Value(0.6)).current;
  const sparkOpacity = useRef(new Animated.Value(0)).current;
  const titleY = useRef(new Animated.Value(20)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(sparkScale, { toValue: 1, useNativeDriver: true, friction: 5 }),
      Animated.timing(sparkOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(titleY, { toValue: 0, duration: 600, delay: 200, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(titleOpacity, { toValue: 1, duration: 600, delay: 200, useNativeDriver: true }),
    ]).start();

    const t = setTimeout(async () => {
      const done = await isOnboarded();
      router.replace(done ? '/(tabs)' : '/onboarding');
    }, 1800);
    return () => clearTimeout(t);
  }, []);

  return (
    <View style={styles.container} testID="splash-screen">
      <LinearGradient
        colors={['#1C0A33', '#0F0C15', '#0F0C15']}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View style={[styles.logoWrap, { opacity: sparkOpacity, transform: [{ scale: sparkScale }] }]}>
        <View style={styles.logoCircle}>
          <MaterialCommunityIcons name="pencil" size={56} color={theme.color.onBrandPrimary} />
          <View style={styles.sparkBadge}>
            <Ionicons name="sparkles" size={20} color={theme.color.onBrandSecondary} />
          </View>
        </View>
      </Animated.View>
      <Animated.View style={{ opacity: titleOpacity, transform: [{ translateY: titleY }], alignItems: 'center' }}>
        <Text style={styles.title} testID="splash-title">SketchSpark</Text>
        <Text style={styles.tagline} testID="splash-tagline">Ignite Your Creativity</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.color.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  logoWrap: { marginBottom: theme.spacing.xl },
  logoCircle: {
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: theme.color.brandPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.color.brand,
    shadowOpacity: 0.6,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  sparkBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.color.brandSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: theme.color.surface,
  },
  title: {
    fontSize: 38,
    fontWeight: '800',
    color: theme.color.onSurface,
    letterSpacing: -0.5,
  },
  tagline: {
    marginTop: theme.spacing.sm,
    fontSize: 15,
    color: theme.color.onSurfaceTertiary,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
});
