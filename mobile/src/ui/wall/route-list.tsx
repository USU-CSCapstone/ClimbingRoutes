import { type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, type FlatList, type ListViewToken, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import type { Uuid } from '@/core/types';
import { useClimbedRoutes, useSavedRoutes } from '@/data/logbook';
import { useTheme } from '@/hooks/use-theme';
import { disciplineText } from '@/ui/components';
import { WallRouteRow } from '@/ui/rows';
import type { usePageScroll } from '@/ui/top-bar';
import type { ShownRoute } from '@/ui/wall/types';

/**
 * A wall's routes, left to right. Tapping one picks it, and tapping it again
 * lets it go. With `renderOpen`, the picked route's row opens to show more
 * about it underneath. A route picked somewhere else, like on the 3D model,
 * scrolls into view.
 */
export function RouteList({
  routes,
  selected,
  onPress,
  linesKnown,
  header,
  renderOpen,
  scroll,
  contentContainerStyle,
}: {
  routes: ShownRoute[];
  selected: Uuid | null;
  onPress: (uuid: Uuid) => void;
  /** False until the route lines have loaded, so "not drawn" isn't claimed early. */
  linesKnown: boolean;
  header?: ReactElement;
  /** What shows under the picked route's row. */
  renderOpen?: (route: ShownRoute) => ReactNode;
  /** The page's scroll, from usePageScroll, when its top bar follows this list. */
  scroll?: ReturnType<typeof usePageScroll>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const list = useRef<FlatList<ShownRoute>>(null);
  const visible = useRef(new Set<string>());
  const retries = useRef(0);
  // FlatList throws if this handler ever changes, so keep the first one (state survives hot reloads).
  const [onViewableItemsChanged] = useState(
    () =>
      ({ viewableItems }: { viewableItems: ListViewToken[] }) => {
        visible.current = new Set(viewableItems.map((v) => v.key));
      },
  );
  const index = routes.findIndex((r) => r.uuid === selected);
  // What the signed-in climber has done and saved, marked on each row.
  const climbed = new Set(useClimbedRoutes().data?.map((c) => c.climb_uuid));
  const saved = new Set(useSavedRoutes().data?.map((s) => s.climb_uuid));

  useEffect(() => {
    if (index < 0 || !selected || visible.current.has(selected)) return;
    retries.current = 0;
    list.current?.scrollToIndex({ index, viewPosition: 0.3 });
  }, [index, selected]);

  return (
    <Animated.FlatList
      ref={list}
      onScroll={scroll?.onScroll}
      scrollEventThrottle={scroll?.scrollEventThrottle}
      data={routes}
      keyExtractor={(r) => r.uuid}
      // Rows are redrawn when the selection or a mark changes.
      extraData={`${selected} ${[...climbed]} ${[...saved]}`}
      onViewableItemsChanged={onViewableItemsChanged}
      viewabilityConfig={VIEWABILITY}
      onScrollToIndexFailed={({ index: failed }) => {
        // Rows can't be scrolled to until they've been measured, so try again shortly.
        if (retries.current >= 3) return;
        retries.current += 1;
        setTimeout(() => list.current?.scrollToIndex({ index: failed, viewPosition: 0.3 }), 250);
      }}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header}
      renderItem={({ item }) => {
        const picked = item.uuid === selected;
        const open = picked && renderOpen != null;
        const status = item.line ? 'In 3D' : linesKnown ? 'Not drawn yet' : null;
        return (
          // The row and what's open under it read as one block.
          <View style={open ? { backgroundColor: theme.backgroundElement } : null}>
            <WallRouteRow
              route={item}
              linesKnown={linesKnown}
              subtitle={[disciplineText(item.disciplines), status].filter(Boolean).join(' · ')}
              onPress={() => onPress(item.uuid)}
              selected={picked}
              chevron={renderOpen ? (picked ? 'up' : 'down') : 'none'}
              climbed={climbed.has(item.uuid)}
              saved={saved.has(item.uuid)}
              divider={!open}
            />
            {open ? (
              <View style={[styles.open, { borderBottomColor: theme.border }]}>{renderOpen(item)}</View>
            ) : null}
          </View>
        );
      }}
      contentContainerStyle={contentContainerStyle}
    />
  );
}

/** A row counts as on screen once it's almost fully visible. */
const VIEWABILITY = { itemVisiblePercentThreshold: 90 };

const styles = StyleSheet.create({
  open: { borderBottomWidth: StyleSheet.hairlineWidth },
});
