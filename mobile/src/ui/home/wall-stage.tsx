import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { type Animated, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Guide, Spacing, TapTarget } from '@/constants/theme';
import { useArea } from '@/data/queries';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { DOM_WEBVIEW } from '@/ui/dom';
import { TERRAIN, WallArt } from '@/ui/guide/media';
import { FEATURED_ROUTES, FEATURED_WALL } from '@/ui/home/featured-wall';
import { CLIP } from '@/ui/kit';
import { MotionPressable } from '@/ui/motion';
import { wallHref } from '@/ui/nav';
import { AppText } from '@/ui/text';
import { VIEWER_BACKGROUND } from '@/ui/wall/model-layer';
import type { PreviewRef } from '@/viewer/route-preview';

// Keep the preview mesh out of the initial web bundle and the native WebView self-contained.
const RoutePreview = lazy(() => import('@/viewer/route-preview'));

const colors = FEATURED_ROUTES.map((route) => route.color);
const labels = FEATURED_ROUTES.map((route) => route.name + ' ' + route.grade);

export function WallStage({ picked, onPick, scrollY, expand = false }: {
  picked: number; onPick: (index: number) => void; expand?: boolean; scrollY?: Animated.Value;
}) {
  const reduced = useReduceMotion();
  const { data } = useArea(FEATURED_WALL.uuid);
  const [state, setState] = useState<'loading' | 'live' | 'fallback'>('loading');
  const { height } = useWindowDimensions();
  const preview = useRef<PreviewRef>(null);
  const offset = useRef(0);
  useEffect(() => {
    if (!scrollY || state === 'fallback' || reduced) return;
    // Remember scrolls made while the WebView is still loading.
    let last = -1;
    function sync(value: number) {
      offset.current = value;
      if (state !== 'live') return;
      const part = Math.min(1, Math.max(0, value / (height * 0.5)));
      if (last === part) return;
      last = part;
      preview.current?.scroll?.(part);
    }
    sync(offset.current);
    const id = scrollY.addListener(({ value }) => sync(value));
    return () => scrollY.removeListener(id);
  }, [scrollY, state, reduced, height]);
  const route = FEATURED_ROUTES[picked];
  const climb = data?.climbs.find((c) => c.name.toLowerCase() === route?.name.toLowerCase());
  return (
    <View style={styles.stage}>
      <Image source={TERRAIN} style={[StyleSheet.absoluteFill, { opacity: 0.065 }]} contentFit="cover" />
      {state !== 'fallback' && reduced !== null ? (
        <Suspense fallback={null}>
          <RoutePreview ref={preview} animated={!!scrollY} selected={picked} onPick={onPick} ink={Guide.ink} colors={colors} labels={labels}
            reduced={reduced} onReady={() => setState('live')} onFailure={() => setState('fallback')}
            dom={{ ...DOM_WEBVIEW, style: styles.fill, scrollEnabled: false }} />
        </Suspense>
      ) : null}
      {state !== 'live' ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: VIEWER_BACKGROUND }]}>
          <WallArt full uuid={FEATURED_WALL.uuid} route={route?.name} />
        </View>
      ) : (
        <View pointerEvents="none" style={styles.hint}>
          <Ionicons name="swap-horizontal-outline" size={17} color={Guide.white} />
          <AppText style={styles.hintText}>Drag to rotate</AppText>
        </View>
      )}
      {expand ? (
        <MotionPressable kind="icon" role="link" accessibilityLabel={route ? 'Open ' + route.name + ' on Date Wall' : 'Open Date Wall'}
          style={styles.expand} onPress={() => router.push(wallHref(FEATURED_WALL.uuid, climb?.uuid))}>
          <View style={styles.circle}><Ionicons name="expand-outline" size={18} color={Guide.white} /></View>
        </MotionPressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, overflow: CLIP, backgroundColor: Guide.backdrop },
  fill: { flex: 1, backgroundColor: 'transparent' },
  hint: { position: 'absolute', bottom: Spacing.two, left: Spacing.two, flexDirection: 'row', alignItems: 'center',
    backgroundColor: Guide.glass, gap: Spacing.one, borderRadius: 24, paddingHorizontal: 10, minHeight: 30 },
  hintText: { color: Guide.white, fontSize: 11, lineHeight: 16, fontWeight: '700' },
  expand: { position: 'absolute', right: 0, top: 0, width: TapTarget, minHeight: TapTarget, justifyContent: 'center', alignItems: 'center' },
  circle: { width: 38, height: 38, borderRadius: 20, backgroundColor: Guide.glass, borderColor: Guide.white + '66',
    borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
