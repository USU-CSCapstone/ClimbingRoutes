import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Guide, MaxContentWidth, Spacing, TapTarget } from '@/constants/theme';
import { useProfile } from '@/data/auth';
import { PhotoButton } from '@/ui/guide/controls';
import { CANYON, Cover } from '@/ui/guide/media';
import { CLIP, Display, Headline, useReduceMotion, useRise } from '@/ui/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { useHrefs } from '@/ui/nav';
import { AppText } from '@/ui/text';

export const SHEET_OVERLAP = 28;

export function Hero({ width, height, scrollY }: { width: number; height: number; scrollY: Animated.Value }) {
  const hrefs = useHrefs();
  const moderator = useProfile().profile?.is_moderator === true;
  const reduce = useReduceMotion();
  const rise = useRise(80);
  const wide = width >= 760;
  const size = Math.round(Math.min(wide ? 148 : 98, width * (wide ? 0.1 : 0.19), height * (wide ? 0.27 : 0.18)));
  const drift = scrollY.interpolate({ inputRange: [-height, 0, height], outputRange: [-height / 2, 0, height * 0.25], extrapolate: 'clamp' });
  const zoom = scrollY.interpolate({ inputRange: [-height, 0], outputRange: [2, 1], extrapolate: 'clamp' });
  return (
    <View style={[styles.hero, { minHeight: height }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, reduce === false && { transform: [{ translateY: drift }, { scale: zoom }] }]}>
        <Cover kind="home" />
      </Animated.View>
      <View style={styles.content}>
        <View style={styles.header}>
          <Svg width={38} height={28} viewBox="0 0 58 38">
            <Path fill={Guide.lime} d="M0 35 22 3h10L10 35Zm17 0L38 3h9L27 35Zm17 0L47 15l10 20H46l-1-5-3 5Z" />
          </Svg>
          <Display style={[styles.brand, width < 370 && { fontSize: 19 }]}>Climbing Routes</Display>
          {moderator ? (
            <PhotoButton icon="shield-outline" label="Moderator dashboard" onPress={() => router.navigate('/(tabs)/profile')} />
          ) : (
            <PhotoButton icon="bookmark-outline" label="Saved routes" onPress={() => router.navigate('/(tabs)/profile?list=saved')} />
          )}
        </View>
        <Animated.View style={rise}>
          <View style={styles.kicker}>
            <View style={styles.line} />
            <AppText style={styles.eyebrow}>Featured area   /   Utah</AppText>
          </View>
          <Headline style={{ fontSize: size, lineHeight: Math.ceil(size * 1.09), color: Guide.white }}>
            {wide ? CANYON.name : 'Logan\nCanyon'}
          </Headline>
          <View style={styles.actions}>
            <MotionPressable role="link" kind="button" onPress={() => router.push(hrefs.area(CANYON.uuid))} style={styles.primary}>
              <AppText style={styles.label}>Explore walls</AppText>
              <HoverShift x={4}><Ionicons name="arrow-forward" color={Guide.ink} size={21} /></HoverShift>
            </MotionPressable>
            <MotionPressable role="link" kind="button" accessibilityLabel="Map of Logan Canyon"
              onPress={() => router.navigate('/(tabs)/(map)/map?focus=logan')} style={[styles.primary, styles.map]}>
              <HoverShift scale={1.12}><Ionicons name="map-outline" color={Guide.white} size={21} /></HoverShift>
              <AppText style={[styles.label, { color: Guide.white }]}>Map</AppText>
            </MotionPressable>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { overflow: CLIP, backgroundColor: Guide.ink },
  content: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', justifyContent: 'space-between', gap: Spacing.four, paddingHorizontal: Spacing.three + Spacing.one, paddingTop: Spacing.three - Spacing.one, paddingBottom: SHEET_OVERLAP + Spacing.four },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  brand: { color: Guide.white, fontSize: 22, lineHeight: 28, letterSpacing: -1, flex: 1 },
  kicker: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center', marginBottom: Spacing.one },
  line: { width: 24, height: 3, backgroundColor: Guide.lime },
  eyebrow: { color: Guide.lime, textTransform: 'uppercase', fontWeight: '800', fontSize: 12, lineHeight: 18, letterSpacing: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.three + Spacing.one },
  primary: { minHeight: TapTarget, paddingHorizontal: Spacing.three, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, backgroundColor: Guide.lime, borderRadius: TapTarget },
  label: { fontSize: 16, lineHeight: 22, color: Guide.ink, fontWeight: '700', letterSpacing: -0.3 },
  map: { backgroundColor: Guide.glass, borderColor: Guide.white, borderWidth: 1 },
});
