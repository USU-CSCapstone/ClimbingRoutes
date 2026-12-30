import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Spacing, TapTarget } from '@/constants/theme';
import type { AreaStats } from '@/core/filters';
import { gradeFromText, gradeValue } from '@/core/grades';
import type { AreaSummary, LatLng } from '@/core/types';
import { usePublishedWalls } from '@/data/models';
import { useTheme } from '@/hooks/use-theme';
import { climbCount } from '@/ui/components';
import { CANYON, Cover, WallArt } from '@/ui/guide/media';
import { CLIP } from '@/ui/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { useHrefs } from '@/ui/nav';
import { AppText } from '@/ui/text';

export type Place = Pick<AreaSummary, 'uuid' | 'name' | 'isLeaf' | 'totalClimbs'> & { location?: LatLng | null };

export function gradeRange(stats?: AreaStats) {
  const grades = Object.keys(stats?.byGrade ?? {}).map(gradeFromText)
    .filter((g) => gradeValue(g) !== null);
  if (!grades.length || grades.some((g) => g?.system !== grades[0]?.system)) return;
  grades.sort((a, b) => gradeValue(a)! - gradeValue(b)!);
  return grades.length === 1 ? grades[0]?.text : grades[0]?.text + ' – ' + grades.at(-1)?.text;
}

export function ModelLabel({ search }: { search?: boolean }) {
  const theme = useTheme();
  const color = search ? theme.pine : theme.accent;
  return (
    <View style={styles.model}>
      <Ionicons name="cube-outline" size={15} color={color} />
      <AppText style={{ color, fontSize: 12, lineHeight: 17, fontWeight: '700' }}>3D</AppText>
    </View>
  );
}

export function GuidePlace({ place, detail, selected, search, large, onPress, onPreview, tray }: {
  place: Place;
  detail?: string;
  selected?: boolean;
  search?: boolean;
  large?: boolean;
  tray?: boolean;
  onPress?: () => void;
  onPreview?: () => void;
}) {
  const theme = useTheme();
  const hrefs = useHrefs();
  const hasModel = usePublishedWalls().data?.has(place.uuid);
  const routes = place.totalClimbs ? climbCount(place.totalClimbs) : undefined;
  const caption = (!place.isLeaf ? [detail, routes] : [routes, detail]).filter(Boolean);
  return (
    <MotionPressable role={onPress ? 'button' : 'link'} kind="row" accessibilityLabel={[place.name, ...caption, hasModel && '3D'].filter(Boolean).join(', ')}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress ?? (() => router.push(hrefs.area(place.uuid, place.isLeaf)))} onHoverIn={onPreview} onFocus={onPreview}
      style={({ hovered }) => [
        styles.row, { borderColor: theme.border }, !tray && { borderBottomWidth: 1 }, large && styles.large, onPress && styles.interactive,
        (selected || hovered) && !tray && { backgroundColor: selected ? search ? theme.sage : theme.selected : theme.backgroundElement },
      ]}>
      <View style={[styles.art, large && styles.largeArt, search && styles.smallArt]} aria-hidden>
        {place.uuid === CANYON.uuid ? <Cover kind="area" /> : <WallArt uuid={place.uuid} location={place.location} />}
      </View>
      <View style={styles.flex}>
        <View style={styles.name}>
          <AppText numberOfLines={1} style={[styles.label, search && { fontSize: 16 }]} color={selected && !search ? 'accent' : 'text'}>{place.name}</AppText>
          {hasModel ? <ModelLabel search={search} /> : null}
        </View>
        <AppText numberOfLines={1} color="textSecondary" style={styles.detail}>{caption.join(' · ')}</AppText>
      </View>
      {tray ? null : <HoverShift x={3}><Ionicons name="chevron-forward" size={17} color={theme.textSecondary} /></HoverShift>}
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 3, minWidth: 0 },
  model: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  row: { minHeight: TapTarget + 10, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: Spacing.three - 3 },
  interactive: { borderRadius: 12, paddingHorizontal: 10 },
  large: { minHeight: 94, gap: Spacing.three },
  art: { width: 66, height: 46, borderRadius: 8, overflow: CLIP },
  largeArt: { width: 95, height: 66, borderRadius: 11 },
  smallArt: { width: 60, height: 43, borderRadius: 8 },
  name: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  label: { fontSize: 17, lineHeight: 23, fontWeight: '700', letterSpacing: -0.42, flexShrink: 1 },
  detail: { fontSize: 13, lineHeight: 19 },
});
