import { router } from 'expo-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, FlatList, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Spacing } from '@/constants/theme';
import type { MapArea, MapNode } from '@/core/types';
import { useHasModel, useLatestModel } from '@/data/models';
import { type MapDot, useMapArea } from '@/data/queries';
import { useTheme } from '@/hooks/use-theme';
import {
  Button,
  Chips,
  climbCount,
  count,
  disciplineText,
  IconButton,
  Message,
  SectionHeader,
  SkeletonRows,
} from '@/ui/components';
import { Display, NATIVE_DRIVER } from '@/ui/kit';
import { useHrefs, wallHref } from '@/ui/nav';
import { PlaceRow, WallRouteRow } from '@/ui/rows';
import { scanHref } from '@/ui/scan/controls';
import { AppText } from '@/ui/text';
import { GradeBar, placeName } from '@/ui/wall/parts';
import { useWall } from '@/ui/wall/use-wall';

/**
 * A wall picked on the map: where it is, its facts and grades, a way into it in
 * 3D, or to scan it when it has no model, its page, and its routes, left to right.
 */
export function WallPanel({ node, onClose }: { node: MapNode; onClose: () => void }) {
  const hrefs = useHrefs();
  const hasModel = useHasModel(node.uuid);
  const model = useLatestModel(node.uuid);
  const { area, routes, linesKnown, facts, place, routesMessage } = useWall(node.uuid, model.data?.id ?? undefined, null);
  const boulder = area.data?.isBoulder ?? false;
  return (
    <FlatList
      data={routes}
      keyExtractor={(r) => r.uuid}
      ListHeaderComponent={
        <View style={styles.header}>
          <PanelTitle place={place} title={node.name} onClose={onClose} />
          <Chips labels={facts} />
          <GradeBar routes={routes} />
          <View style={styles.actions}>
            {hasModel ? (
              <Button label="View in 3D" icon="cube-outline" size="small" onPress={() => router.push(wallHref(node.uuid))} />
            ) : boulder ? null : (
              <Button label="Scan this wall" icon="scan-outline" size="small" onPress={() => router.push(scanHref(node.uuid))} />
            )}
            <Button
              label="Wall page"
              trailingIcon="chevron-forward"
              variant="secondary"
              size="small"
              onPress={() => router.push(hrefs.wall(node.uuid))}
            />
          </View>
          <SectionHeader title="Routes" detail={routes.length ? 'Left to right' : undefined} style={styles.section} />
          {area.isPending ? (
            <View style={styles.bleed}>
              <SkeletonRows count={3} tile={false} />
            </View>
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
  const { area, children, isPending, error } = useMapArea(node.uuid);
  return (
    <FlatList
      data={children}
      keyExtractor={(c) => c.uuid}
      ListHeaderComponent={
        <View style={styles.header}>
          <PanelTitle place={placeName(area)} title={node.name} onClose={onClose} />
          <Chips labels={areaFacts(node.totalClimbs, children)} />
          <View style={styles.actions}>
            <Button
              label="Area page"
              trailingIcon="chevron-forward"
              variant="secondary"
              size="small"
              onPress={() => router.push(hrefs.area(node.uuid))}
            />
          </View>
          <SectionHeader title="Walls and areas" style={styles.section} />
          {isPending ? (
            <View style={styles.bleed}>
              <SkeletonRows count={3} />
            </View>
          ) : null}
          {error ? <Message icon="cloud-offline-outline" title="Couldn't load this area" detail={error.message} /> : null}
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
      <IconButton icon="close" label="Close" onPress={onClose} size={36} />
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
  const [shown] = useState(() => new Animated.Value(0));
  const latest = useRef(onClosed);
  useEffect(() => {
    latest.current = onClosed;
  });

  useEffect(() => {
    const animation = open
      ? Animated.spring(shown, { toValue: 1, bounciness: 0, speed: 16, useNativeDriver: NATIVE_DRIVER })
      : Animated.timing(shown, { toValue: 0, duration: 180, useNativeDriver: NATIVE_DRIVER });
    animation.start(({ finished }) => {
      if (finished && !open) latest.current();
    });
    return () => animation.stop();
  }, [open, shown]);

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
  frameWide: { borderRadius: 24 },
  framePhone: { borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginTop: Spacing.two },
});
