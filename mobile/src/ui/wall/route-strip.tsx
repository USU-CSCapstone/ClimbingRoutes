import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useLayoutEffect, useRef } from 'react';
import {
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { Difficulty, Spacing, TapTarget } from '@/constants/theme';
import type { Uuid } from '@/core/types';
import { useClimbedRoutes } from '@/data/logbook';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useTheme } from '@/hooks/use-theme';
import { AppText } from '@/ui/text';
import { GradePill, NumberBadge } from '@/ui/wall/parts';
import { CARD_HEIGHT, RouteCard } from '@/ui/wall/route-card';
import type { ShownRoute, WallInfo } from '@/ui/wall/types';

export const PILL_HEIGHT = TapTarget;
const SIDE = Spacing.three;
const GAP = Spacing.two + Spacing.half;
/** How much of the next card shows, so it's clear the cards swipe. */
const PEEK = 30;
/** Room under the cards for their shadow, which the scroll view would otherwise clip. */
const SHADOW_ROOM = Spacing.three;

/** How tall the strip is, so the camera can frame routes above it. */
export function stripHeight(cards: boolean): number {
  return cards ? CARD_HEIGHT + SHADOW_ROOM : PILL_HEIGHT;
}

/**
 * The bottom of the phone layout. With no route selected, a row of route
 * pills; with one, a card per route that swipes left and right, and the
 * card that comes to rest becomes the selected route.
 */
export function RouteStrip({
  wall,
  routes,
  index,
  linesKnown,
  onSelect,
  onMore,
}: {
  wall: WallInfo;
  routes: ShownRoute[];
  /** The selected route's place in `routes`, or -1. */
  index: number;
  linesKnown: boolean;
  onSelect: (uuid: Uuid | null) => void;
  onMore: (route: ShownRoute) => void;
}) {
  if (index < 0) return <RoutePills routes={routes} linesKnown={linesKnown} onSelect={onSelect} />;
  return <RouteCards wall={wall} routes={routes} index={index} linesKnown={linesKnown} onSelect={onSelect} onMore={onMore} />;
}

function RoutePills({
  routes,
  linesKnown,
  onSelect,
}: {
  routes: ShownRoute[];
  linesKnown: boolean;
  onSelect: (uuid: Uuid) => void;
}) {
  const theme = useTheme();
  // Routes the signed-in climber has done get a tick.
  const climbed = new Set(useClimbedRoutes().data?.map((c) => c.climb_uuid));
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
      {routes.map((route) => (
        <Pressable
          key={route.uuid}
          role="button"
          accessibilityLabel={`${route.number}. ${route.name}, ${route.grade?.text ?? 'no grade'}${climbed.has(route.uuid) ? ', climbed' : ''}`}
          onPress={() => onSelect(route.uuid)}
          style={({ pressed }) => [
            styles.pill,
            { backgroundColor: theme.background, borderColor: theme.border },
            route.dimmed && styles.dimmed,
            pressed && styles.pressed,
          ]}>
          <NumberBadge route={route} linesKnown={linesKnown} size={32} />
          <AppText numberOfLines={1} style={styles.pillName}>
            {route.name}
          </AppText>
          {climbed.has(route.uuid) ? <Ionicons name="checkmark-circle" size={18} color={Difficulty[0].mark} /> : null}
          <GradePill grade={route.grade} />
        </Pressable>
      ))}
    </ScrollView>
  );
}

function RouteCards({
  wall,
  routes,
  index,
  linesKnown,
  onSelect,
  onMore,
}: {
  wall: WallInfo;
  routes: ShownRoute[];
  index: number;
  linesKnown: boolean;
  onSelect: (uuid: Uuid | null) => void;
  onMore: (route: ShownRoute) => void;
}) {
  const { width } = useWindowDimensions();
  // Only show a sliver of the next card when it leaves room for all three actions.
  const available = width - 2 * SIDE;
  const peek = routes.length > 1 ? Math.min(PEEK, Math.max(0, available - 300)) : 0;
  const cardWidth = Math.min(available - peek, 420);
  const interval = cardWidth + GAP;
  const reduce = useReduceMotion();
  const list = useRef<FlatList<ShownRoute>>(null);
  /** The card the strip rests on, which matches the selection once a swipe settles. */
  const resting = useRef(index);
  const offset = useRef(index * interval);
  /** The card spacing the strip was last placed for. */
  const spacing = useRef(interval);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);

  // A route picked on the model slides its card into place.
  useEffect(() => {
    if (resting.current === index) return;
    resting.current = index;
    list.current?.scrollToOffset({ offset: index * interval, animated: reduce === false });
  }, [index, interval, reduce]);

  // The cards resize with a narrow window. Put the resting card back in place: at the
  // old scroll distance the strip sits between two cards, and the next scroll picks a neighbor.
  useLayoutEffect(() => {
    if (spacing.current === interval) return;
    spacing.current = interval;
    if (settle.current) clearTimeout(settle.current);
    offset.current = resting.current * interval;
    list.current?.scrollToOffset({ offset: offset.current, animated: false });
  }, [interval]);

  useEffect(
    () => () => {
      if (settle.current) clearTimeout(settle.current);
    },
    [],
  );

  // Native snaps on its own; web has no interval snapping, so both also snap here once scrolling stops.
  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    // The web reports a last scroll 100 ms after scrolling stops, even if the strip has gone
    // by then (the window grew into the wide layout). A removed list reads as scrolled to
    // the start, which would select the first route.
    if (!list.current) return;
    offset.current = e.nativeEvent.contentOffset.x;
    if (settle.current) clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const nearest = Math.max(0, Math.min(routes.length - 1, Math.round(offset.current / interval)));
      if (Math.abs(offset.current - nearest * interval) > 1) {
        list.current?.scrollToOffset({ offset: nearest * interval, animated: reduce === false });
      }
      if (nearest !== resting.current) {
        resting.current = nearest;
        onSelect(routes[nearest].uuid);
      }
    }, 140);
  }

  return (
    <FlatList
      ref={list}
      horizontal
      data={routes}
      keyExtractor={(r) => r.uuid}
      getItemLayout={(_, i) => ({ length: interval, offset: interval * i, index: i })}
      initialScrollIndex={index}
      snapToInterval={interval}
      decelerationRate="fast"
      disableIntervalMomentum
      showsHorizontalScrollIndicator={false}
      onScroll={onScroll}
      scrollEventThrottle={32}
      style={{ height: stripHeight(true) }}
      contentContainerStyle={{ paddingLeft: SIDE, paddingRight: width - SIDE - cardWidth }}
      // The card in view loads its description, so the cards redraw when it changes.
      extraData={index}
      renderItem={({ item, index: i }) => (
        <View style={{ width: interval }}>
          <RouteCard
            wall={wall}
            route={item}
            index={i}
            total={routes.length}
            linesKnown={linesKnown}
            active={i === index}
            onClose={() => onSelect(null)}
            onMore={() => onMore(item)}
            style={{ width: cardWidth }}
          />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  pills: { paddingHorizontal: SIDE, gap: Spacing.two },
  pill: {
    height: PILL_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingLeft: Spacing.one + Spacing.half,
    paddingRight: Spacing.two + Spacing.half,
    borderRadius: PILL_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pillName: { fontWeight: '600', maxWidth: 160 },
  pressed: { opacity: 0.75 },
  dimmed: { opacity: 0.45 },
});
