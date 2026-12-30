import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { POPULAR } from '@/constants/locations';
import { TapTarget } from '@/constants/theme';
import type { Area } from '@/core/types';
import { type SavedPlace, useLibrary } from '@/data/guide-prefs';
import { useAreas } from '@/data/queries';
import { useTheme } from '@/hooks/use-theme';
import { PageTitle } from '@/ui/components';
import { tap } from '@/ui/haptics';
import { MotionPressable } from '@/ui/motion';
import { AppText } from '@/ui/text';

export function placeResult(area: Area): SavedPlace {
  const { uuid, name, location, isLeaf, totalClimbs } = area;
  return { kind: 'area', uuid, name, location, isLeaf, totalClimbs, path: area.path.map((p) => p.name) };
}

/** Keep all three shortcuts usable even when their route counts are offline. */
export function usePopular() {
  const data = useAreas(POPULAR.map((place) => place.uuid));
  return POPULAR.map(({ uuid, name, state }, i): SavedPlace => data[i] ? placeResult(data[i]) :
    { kind: 'area', uuid, name, path: ['USA', state], isLeaf: false, totalClimbs: 0 });
}

export function PlaceTitle({ area }: { area: Area }) {
  return (
    <View style={styles.line}>
      <View style={{ flex: 1 }}><PageTitle>{area.name}</PageTitle></View>
      <PlaceBookmark place={placeResult(area)} />
    </View>
  );
}

export function PlaceBookmark({ place }: { place: SavedPlace }) {
  const theme = useTheme();
  const library = useLibrary();
  const saved = library.places.some((p) => p.uuid === place.uuid);
  return (
    <MotionPressable role="button" kind="icon" aria-pressed={saved} style={styles.bookmark}
      accessibilityLabel={(saved ? 'Unsave ' : 'Save ') + place.name}
      onPress={() => { tap(); library.toggle(place); }}>
      {library.error ? <AppText type="small" color="danger" role="alert">Retry</AppText> :
        <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={21} color={theme.pine} />}
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center' },
  bookmark: { minHeight: TapTarget, minWidth: 40, alignItems: 'center', justifyContent: 'center' },
});
