import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SerifFont, Spacing } from '@/constants/theme';
import type { Uuid } from '@/core/types';
import { FilterBar } from '@/ui/filters';
import { AppText } from '@/ui/text';
import { FactChips, GradeSpread, RoundButton, RouteList } from '@/ui/wall/parts';
import { Sheet } from '@/ui/wall/sheet';
import type { ShownRoute, WallInfo } from '@/ui/wall/types';

/**
 * Every route on the wall, in a sheet that slides up over the model. Drag
 * the top of the sheet down, tap the model above it, or pick a route to
 * close it.
 */
export function RoutesSheet({
  wall,
  place,
  facts,
  routes,
  selected,
  linesKnown,
  onSelect,
  onClose,
}: {
  wall: WallInfo;
  place: string | null;
  facts: string[];
  routes: ShownRoute[];
  selected: Uuid | null;
  linesKnown: boolean;
  onSelect: (uuid: Uuid) => void;
  /** Called once the sheet has slid away. */
  onClose: () => void;
}) {
  const safe = useSafeAreaInsets();
  return (
    <Sheet
      closeLabel="Close all routes"
      onClose={onClose}
      top={(dismiss) => (
        <View style={styles.top}>
          <View style={styles.heading}>
            <View style={styles.fill}>
              {place ? (
                <AppText type="small" color="textSecondary">
                  {place}
                </AppText>
              ) : null}
              <AppText style={[styles.title, { fontFamily: SerifFont }]}>{wall.name}</AppText>
            </View>
            <RoundButton icon="close" label="Close all routes" onPress={dismiss} />
          </View>
          <FactChips facts={facts} routes={routes} />
          <GradeSpread routes={routes} />
          <FilterBar style={styles.filters} />
        </View>
      )}>
      {(dismiss) => (
        <RouteList
          routes={routes}
          selected={selected}
          linesKnown={linesKnown}
          onPress={(uuid) => {
            onSelect(uuid);
            dismiss();
          }}
          contentContainerStyle={{ paddingBottom: safe.bottom + Spacing.four }}
        />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  top: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.three, gap: Spacing.three },
  heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  title: { fontSize: 30, lineHeight: 36 },
  // The chips scroll edge to edge, past the sheet's padding.
  filters: { marginHorizontal: -Spacing.three },
});
