import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, SerifFont, Spacing } from '@/constants/theme';
import type { Uuid } from '@/core/types';
import { useTheme } from '@/hooks/use-theme';
import { FilterBar } from '@/ui/filters';
import { ScanCard } from '@/ui/scan/scan-card';
import { AppText } from '@/ui/text';
import { FactChips, RoundButton, RouteList } from '@/ui/wall/parts';
import { CARD_HEIGHT, RouteCard } from '@/ui/wall/route-card';
import { RouteDetailsSheet } from '@/ui/wall/route-details';
import { RouteStrip, stripHeight } from '@/ui/wall/route-strip';
import type { ShownRoute, WallInfo } from '@/ui/wall/types';
import { useWall } from '@/ui/wall/use-wall';

/** From this width the selected route shows as one card rather than a strip that swipes. */
const WIDE = 700;
const CARD_WIDTH = 420;

/**
 * The page for a wall with no 3D model: its routes, left to right, are the page.
 * A one-line card above them offers a scan. Picking a route brings up the same
 * card as on the 3D page, docked at the bottom.
 */
export function WallListView({
  wall,
  isBoulder,
  selected,
  onSelect,
}: {
  wall: WallInfo;
  isBoulder: boolean;
  selected: Uuid | null;
  onSelect: (uuid: Uuid | null) => void;
}) {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;
  const { routes, linesKnown, index, selectedRoute, facts, place, routesMessage, back } = useWall(
    wall.uuid,
    undefined,
    selected,
  );
  const [details, setDetails] = useState<ShownRoute | null>(null);

  const cardRoom = selectedRoute ? stripHeight(true) + Spacing.three : 0;

  return (
    <View style={[styles.page, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: wall.name }} />
      <StatusBar style="auto" />
      <RouteList
        routes={routes}
        selected={selectedRoute?.uuid ?? null}
        linesKnown={linesKnown}
        onPress={(uuid) => onSelect(uuid === selectedRoute?.uuid ? null : uuid)}
        header={
          <View style={[styles.header, { paddingTop: safe.top + Spacing.two }]}>
            <View style={styles.backRow}>
              <RoundButton icon="chevron-back" label="Back" onPress={back} size={34} />
              <AppText type="small" color="textSecondary" numberOfLines={1} style={styles.flex}>
                {place ?? ''}
              </AppText>
            </View>
            <AppText style={[styles.title, { fontFamily: SerifFont }]}>{wall.name}</AppText>
            <FactChips facts={facts} />
            {isBoulder ? (
              <AppText type="small" color="textSecondary">
                No 3D model of this boulder yet.
              </AppText>
            ) : (
              <ScanCard wallUuid={wall.uuid} collapsible />
            )}
            <FilterBar style={styles.filters} />
            <AppText type="label" color="textSecondary" style={styles.listLabel}>
              {routesMessage ?? 'Routes, left to right'}
            </AppText>
          </View>
        }
        contentContainerStyle={[styles.list, { paddingBottom: safe.bottom + Spacing.four + cardRoom }]}
      />
      {selectedRoute ? (
        <View style={[styles.dock, { bottom: safe.bottom + Spacing.two }]}>
          {wide ? (
            <RouteCard
              route={selectedRoute}
              index={index}
              total={routes.length}
              linesKnown={linesKnown}
              onPrevious={() => onSelect(routes[index - 1]?.uuid ?? selectedRoute.uuid)}
              onNext={() => onSelect(routes[index + 1]?.uuid ?? selectedRoute.uuid)}
              onClose={() => onSelect(null)}
              onMore={() => setDetails(selectedRoute)}
              style={styles.wideCard}
            />
          ) : (
            <RouteStrip routes={routes} index={index} linesKnown={linesKnown} onSelect={onSelect} onMore={setDetails} />
          )}
        </View>
      ) : null}
      {details ? (
        <RouteDetailsSheet route={details} linesKnown={linesKnown} onClose={() => setDetails(null)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  flex: { flex: 1 },
  list: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two, gap: Spacing.three },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  title: { fontSize: 32, lineHeight: 38, marginTop: -Spacing.two },
  // The chips scroll edge to edge, past the header's padding.
  filters: { marginHorizontal: -Spacing.three },
  listLabel: { marginTop: Spacing.one },
  dock: { position: 'absolute', left: 0, right: 0 },
  wideCard: { width: CARD_WIDTH, height: CARD_HEIGHT, alignSelf: 'center' },
});
