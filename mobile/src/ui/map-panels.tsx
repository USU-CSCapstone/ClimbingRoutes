import { router } from 'expo-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, FlatList, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Spacing } from '@/constants/theme';
import type { MapArea, MapNode } from '@/core/types';
import { useLatestModel } from '@/data/models';
import { type MapDot, useMapArea } from '@/data/queries';
import { useTheme } from '@/hooks/use-theme';
import {
  Button,
  climbCount,
  CloseButton,
  count,
  disciplineText,
  Facts,
  Message,
  SectionHeader,
  SkeletonRows,
} from '@/ui/components';
import { Display, NATIVE_DRIVER, useReduceMotion } from '@/ui/kit';
import { useHrefs } from '@/ui/nav';
import { PlaceRow, WallRouteRow } from '@/ui/rows';
import { AppText } from '@/ui/text';
import { GradeBar, placeName, WallFacts } from '@/ui/wall/parts';
import { useWall } from '@/ui/wall/use-wall';

/**
 * A wall picked on the map: where it is, its facts and grades, the way to its
 * page, and its routes, left to right. The wall's page is where its 3D model
 * is, or the offer to scan it, so the panel has the one button for either.
 */
export function WallPanel({ node, onClose }: { node: MapNode; onClose: () => void }) {
  const hrefs = useHrefs();
  const model = useLatestModel(node.uuid);
  const { area, routes, linesKnown, facts, place, routesMessage } = useWall(node.uuid, model.data?.id ?? undefined, null);
  return (
    <FlatList
      data={routes}
      keyExtractor={(r) => r.uuid}
      ListHeaderComponent={
        <View style={styles.header}>
          <PanelTitle place={place} title={node.name} onClose={onClose} />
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
      contentContainerStyle={styles.list}
    />
  );
}

/**
 * An area picked on the map: its walls and sub-areas, by name. Picking one
 * moves the map to it and opens its own panel.
 */
export function AreaPanel({
  node,
  onPick,
  onClose,
}: {
  node: MapNode;
  onPick: (node: MapNode, parent: MapArea) => void;
  onClose: () => void;
}) {
  const hrefs = useHrefs();
  const { area, children, isPending, error, refetch, isRefetching } = useMapArea(node.uuid);
  return (
    <FlatList
      data={children}
      keyExtractor={(c) => c.uuid}
      ListHeaderComponent={
        <View style={styles.header}>
          <PanelTitle place={placeName(area)} title={node.name} onClose={onClose} />
          <Facts facts={areaFacts(node.totalClimbs, children)} />
          <View style={styles.actions}>
            <Button label="Area page" trailingIcon="chevron-forward" size="small" onPress={() => router.push(hrefs.area(node.uuid))} />
          </View>
          <SectionHeader title="Walls and areas" style={styles.section} />
          {isPending ? (
            <View style={styles.bleed}>
              <SkeletonRows count={3} />
            </View>
          ) : null}
          {error && !area ? (
            <Message icon="cloud-offline-outline" title="Couldn't load this area" detail={error.message} onRetry={() => refetch()} retrying={isRefetching} />
          ) : null}
          {!isPending && !error && children.length === 0 ? (
            <AppText color="textSecondary" style={styles.message}>
              OpenBeta has nothing here to show on the map.
            </AppText>
          ) : null}
        </View>
      }
      renderItem={({ item }) => (
        <PlaceRow
          uuid={item.uuid}
          name={item.name}
          totalClimbs={item.totalClimbs}
          isLeaf={item.isLeaf}
          onPress={() => area && onPick(item, area)}
        />
      )}
      contentContainerStyle={styles.list}
    />
  );
}

/** Short facts for an area's panel, like "1,204 routes", "12 walls" and "1 in 3D". */
function areaFacts(totalClimbs: number, children: MapDot[]): string[] {
  const walls = children.filter((c) => c.isLeaf).length;
  const areas = children.length - walls;
  const modeled = children.filter((c) => c.hasModel).length;
  return [
    climbCount(totalClimbs),
    walls ? count(walls, 'wall') : null,
    areas ? count(areas, 'area') : null,
    modeled ? `${modeled} in 3D` : null,
  ].filter((f): f is string => f != null);
}

function PanelTitle({ place, title, onClose }: { place: string | null; title: string; onClose: () => void }) {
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
      <CloseButton onPress={onClose} />
    </View>
  );
}

/**
 * The card a panel sits in: down the left on a wide screen, and on a phone a
 * sheet over the bottom of the map with a grabber at its top.
 */
export function PanelFrame({ wide, children }: { wide: boolean; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.frame, wide ? styles.frameWide : styles.framePhone, { backgroundColor: theme.background }]}>
      {wide ? null : <View style={[styles.grabber, { backgroundColor: theme.border }]} />}
      {children}
    </View>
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
  list: { paddingBottom: Spacing.four },
  header: { paddingHorizontal: Spacing.three, paddingTop: Spacing.three, gap: Spacing.three - Spacing.one },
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
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginTop: Spacing.two },
});
