import { router } from 'expo-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, FlatList, PanResponder, Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing, TapTarget } from '@/constants/theme';
import type { MapNode } from '@/core/types';
import { useLatestModel } from '@/data/models';
import { useTheme } from '@/hooks/use-theme';
import {
  Button,
  disciplineText,
  SectionHeader,
  SkeletonRows,
} from '@/ui/components';
import { Display, NATIVE_DRIVER, useReduceMotion } from '@/ui/kit';
import { useHrefs } from '@/ui/nav';
import { WallRouteRow } from '@/ui/rows';
import { AppText } from '@/ui/text';
import { GradeBar, WallFacts } from '@/ui/wall/parts';
import { useWall } from '@/ui/wall/use-wall';

/**
 * A wall picked on the map: where it is, its facts and grades, the way to its
 * page, and its routes, left to right. The wall's page is where its 3D model
 * is, or the offer to scan it, so the panel has the one button for either.
 */
export function WallPanel({ node }: { node: MapNode }) {
  const hrefs = useHrefs();
  const safe = useSafeAreaInsets();
  const model = useLatestModel(node.uuid);
  const { area, routes, linesKnown, facts, place, routesMessage } = useWall(node.uuid, model.data?.id ?? undefined, null);
  return (
    <FlatList
      data={routes}
      keyExtractor={(r) => r.uuid}
      ListHeaderComponent={
        <View style={styles.header}>
          <PanelTitle place={place} title={node.name} />
          <WallFacts facts={facts} routes={routes} />
          <GradeBar routes={routes} />
          <View style={styles.actions}>
            <Button label="Wall page" trailingIcon="chevron-forward" size="small" onPress={() => router.push(hrefs.wall(node.uuid))} />
          </View>
          <SectionHeader title="Routes" detail={routes.length ? 'Left to right' : undefined} style={styles.section} />
          {area.isPending ? (
            <View style={styles.bleed}>
              <SkeletonRows count={3} tile={false} />
            </View>
          ) : null}
          {area.error && !area.data ? (
            <Button size="small" label="Try again" icon="refresh" busy={area.isFetching} onPress={() => area.refetch()} />
          ) : null}
          {routesMessage && !area.isPending ? (
            <AppText color="textSecondary" style={styles.message}>
              {routesMessage}
            </AppText>
          ) : null}
        </View>
      }
      renderItem={({ item }) => (
        <WallRouteRow
          route={item}
          linesKnown={linesKnown}
          subtitle={disciplineText(item.disciplines)}
          href={hrefs.climb(item.uuid)}
        />
      )}
      contentContainerStyle={{ paddingBottom: Spacing.four + safe.bottom }}
    />
  );
}

function PanelTitle({ place, title }: { place: string | null; title: string }) {
  return (
    <View style={styles.titleRow}>
      <View style={styles.flex}>
        {place ? (
          <AppText color="textSecondary" numberOfLines={1} style={styles.place}>
            {place}
          </AppText>
        ) : null}
        <Display numberOfLines={2} style={styles.title}>
          {title}
        </Display>
      </View>
    </View>
  );
}

/** Drag the handle or tap it with a keyboard or screen reader. Keep the list scrollable. */
export function PanelFrame({ wide, children, onClose }: { wide: boolean; children: ReactNode; onClose: () => void }) {
  const theme = useTheme();
  const reduce = useReduceMotion();
  const [drag] = useState(() => new Animated.Value(0));
  const reset = () => Animated.spring(drag, { toValue: 0, bounciness: 0, useNativeDriver: NATIVE_DRIVER }).start();
  const pan = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => g.dy > 4 && g.dy > Math.abs(g.dx),
    onPanResponderMove: (_, g) => { if (reduce === false) drag.setValue(Math.max(0, g.dy)); },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 55 || (g.dy > 14 && g.vy > 0.6)) onClose();
      else reset();
    },
    onPanResponderTerminate: reset,
  });
  return (
    <Animated.View style={[styles.frame, wide ? styles.frameWide : styles.framePhone,
      { backgroundColor: theme.background, transform: [{ translateY: drag }] }]}>
      <View {...(wide ? {} : pan.panHandlers)} style={styles.handle}>
        <Pressable accessibilityLabel={wide ? 'Back to places' : 'Collapse routes'} role="button"
          onPress={onClose} style={[styles.handle, { width: '100%' }]}>
          {wide ? <AppText color="accent" type="small">‹  Back to places</AppText> :
            <View style={[styles.grabber, { backgroundColor: theme.textSecondary }]} />}
        </Pressable>
      </View>
      {children}
    </Animated.View>
  );
}

/** Slides in from off one edge while `open`, and back out before `onClosed`. */
export function SlideIn({
  open,
  from,
  distance,
  onClosed,
  style,
  children,
}: {
  open: boolean;
  from: 'left' | 'bottom';
  /** How far off screen it starts, in pixels. */
  distance: number;
  onClosed: () => void;
  style: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reduce = useReduceMotion();
  const [shown] = useState(() => new Animated.Value(reduce === false ? 0 : 1));
  const latest = useRef(onClosed);
  useEffect(() => {
    latest.current = onClosed;
  });

  useEffect(() => {
    if (reduce !== false) {
      shown.setValue(open ? 1 : 0);
      if (!open) latest.current();
      return;
    }
    const animation = open
      ? Animated.spring(shown, { toValue: 1, bounciness: 0, speed: 16, useNativeDriver: NATIVE_DRIVER })
      : Animated.timing(shown, { toValue: 0, duration: 180, useNativeDriver: NATIVE_DRIVER });
    animation.start(({ finished }) => {
      if (finished && !open) latest.current();
    });
    return () => animation.stop();
  }, [open, shown, reduce]);

  const offset = shown.interpolate({ inputRange: [0, 1], outputRange: [from === 'left' ? -distance : distance, 0] });
  const transform = from === 'left' ? [{ translateX: offset }] : [{ translateY: offset }];
  return <Animated.View style={[style, { transform }]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: Spacing.three, paddingTop: 0, gap: Spacing.three - Spacing.one },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three - Spacing.one },
  place: { fontSize: 14.5, lineHeight: 19 },
  title: { fontSize: 26, lineHeight: 31, letterSpacing: -0.7 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.one },
  section: { marginTop: Spacing.three },
  message: { paddingVertical: Spacing.two },
  // Placeholder rows reach the panel's edges, as the rows they stand in for do.
  bleed: { marginHorizontal: -Spacing.three },
  frame: { flex: 1, overflow: 'hidden', boxShadow: '0 6px 28px rgba(0, 0, 0, 0.22)' },
  frameWide: { boxShadow: 'none' },
  framePhone: { borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  handle: { minHeight: TapTarget, justifyContent: 'center', alignItems: 'center', touchAction: 'none' },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3 },
});
