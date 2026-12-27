import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Animated, StyleSheet, View } from 'react-native';

import { Guide, Spacing, TapTarget } from '@/constants/theme';
import { useGuideLayout } from '@/hooks/use-guide-layout';
import { Cover } from '@/ui/guide/media';
import { CLIP, Headline, useReduceMotion, useRise } from '@/ui/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { EXPLORE } from '@/ui/nav';
import { AppText } from '@/ui/text';

export const SHEET_OVERLAP = 28;

export function Hero({ scrollY }: { scrollY: Animated.Value }) {
  const { wide, width, height, gutter } = useGuideLayout();
  const size = Math.round(Math.min(wide ? 86 : 54, width * (wide ? 0.049 : 0.09)));
  const tall = wide ? Math.max(314, Math.min(470, height * 0.41)) : Math.max(225, Math.min(380, height * 0.3));
  const reduce = useReduceMotion();
  const rise = useRise(80);
  const drift = scrollY.interpolate({ inputRange: [-tall, 0, tall], outputRange: [-tall / 2, 0, tall * 0.18], extrapolate: 'clamp' });
  const zoom = scrollY.interpolate({ inputRange: [-tall, 0], outputRange: [2, 1], extrapolate: 'clamp' });
  return (
    <View style={[styles.hero, { minHeight: tall, paddingHorizontal: gutter }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, reduce === false && { transform: [{ translateY: drift }, { scale: zoom }] }]}>
        <Cover kind="home" />
      </Animated.View>
      <Animated.View style={rise}>
        <Headline style={{ fontSize: size, letterSpacing: -size * 0.055, lineHeight: Math.ceil(size * 1.08), color: Guide.white }}>
          {width >= 700 ? 'Find your next climb' : 'Find your\nnext climb'}
        </Headline>
        <View style={[styles.actions, { marginTop: wide ? Spacing.four : Spacing.two }]}>
          <MotionPressable role="link" accessibilityLabel="Explore areas" onPress={() => router.navigate(EXPLORE)} style={styles.hit}>
            <View style={[styles.action, wide && styles.large]}>
              <AppText style={styles.label}>Explore areas</AppText>
              <HoverShift x={3}><Ionicons name="arrow-forward" color={Guide.ink} size={19} /></HoverShift>
            </View>
          </MotionPressable>
          <MotionPressable role="link" accessibilityLabel="Open map" onPress={() => router.navigate('/(tabs)/(map)/map?focus=logan')} style={styles.hit}>
            <View style={[styles.action, wide && styles.large, styles.map]}>
              <HoverShift scale={1.1}><Ionicons name="map-outline" color={Guide.white} size={19} /></HoverShift>
              <AppText style={[styles.label, { color: Guide.white }]}>Open map</AppText>
            </View>
          </MotionPressable>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { justifyContent: 'center', overflow: CLIP, paddingVertical: Spacing.four },
  actions: { flexDirection: 'row', gap: Spacing.two + 2, flexWrap: 'wrap' },
  hit: { minHeight: TapTarget, justifyContent: 'center' },
  action: { minHeight: 43, paddingHorizontal: Spacing.three - 2, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, backgroundColor: Guide.white, borderRadius: 32 },
  large: { minHeight: 50, paddingHorizontal: Spacing.four },
  map: { backgroundColor: Guide.glass, borderWidth: 1, borderColor: Guide.white + '99' },
  label: { fontSize: 14, fontWeight: '700', color: Guide.ink, letterSpacing: -0.3 },
});
