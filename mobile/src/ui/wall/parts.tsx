import Ionicons from '@expo/vector-icons/Ionicons';
import { type ComponentProps, type ReactElement, useEffect, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  type ListViewToken,
  Pressable,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';

import { Colors, Difficulty, Spacing, TapTarget, UngradedLine } from '@/constants/theme';
import { difficultyBand, gradeValue } from '@/core/grades';
import type { Area, Grade, Uuid } from '@/core/types';
import { useClimbedRoutes, useSavedRoutes } from '@/data/logbook';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { climbCount, disciplineText, GradePill } from '@/ui/components';
import { MotionPressable, PRESS } from '@/ui/motion';
import { AppText } from '@/ui/text';
import type { ShownRoute } from '@/ui/wall/types';

/** Dark glass for controls that float over the model. */
export const OnModel = { background: 'rgba(15, 16, 19, 0.78)', text: Colors.dark.text, muted: Colors.dark.textSecondary };

/** The route's number on the wall: filled in its line color once drawn, dashed until then. */
/** Lines are drawn in their difficulty's color, or white when the grade has no band. */
export function lineColor(grade: Grade | null): string {
  const band = difficultyBand(grade);
  return band == null ? UngradedLine : Difficulty[band].line;
}

export function NumberBadge({
  route,
  linesKnown,
  size = 28,
}: {
  route: ShownRoute;
  /** False until the route lines file has loaded, so "not drawn" isn't claimed early. */
  linesKnown: boolean;
  size?: number;
}) {
  const theme = useTheme();
  const drawn = route.line != null;
  return (
    <View
      style={[
        styles.number,
        { width: size, height: size, borderRadius: size / 2 },
        drawn
          ? { backgroundColor: route.color, borderColor: 'rgba(0, 0, 0, 0.25)' }
          : [linesKnown && styles.dashed, { borderColor: theme.textSecondary }],
      ]}>
      <AppText
        style={[
          styles.numberText,
          { fontSize: Math.round(size * 0.46), lineHeight: Math.round(size * 0.6) },
          { color: drawn ? '#000000' : theme.textSecondary },
        ]}>
        {route.number}
      </AppText>
    </View>
  );
}

export { GradePill } from '@/ui/components';

/** Short facts for the wall's header, like "6 sport", "5.5 to 5.10a" and "2 in 3D". */
export function wallFacts(routes: ShownRoute[], linesKnown: boolean): string[] {
  if (!routes.length) return [];
  const facts: string[] = [];
  const kinds = new Set(routes.map((r) => r.disciplines[0] ?? null));
  const [only] = kinds;
  facts.push(kinds.size === 1 && only ? `${routes.length} ${disciplineText([only]).toLowerCase()}` : climbCount(routes.length));
  const graded = routes
    .map((r) => ({ grade: r.grade, value: gradeValue(r.grade) }))
    .filter((g): g is { grade: Grade; value: number } => g.grade != null && g.value != null)
    .sort((a, b) => a.value - b.value);
  if (graded.length) {
    const low = graded[0].grade.text;
    const high = graded[graded.length - 1].grade.text;
    facts.push(low === high ? low : `${low} to ${high}`);
  }
  if (linesKnown) {
    const drawn = routes.filter((r) => r.line).length;
    facts.push(drawn ? `${drawn} in 3D` : 'None in 3D yet');
  }
  return facts;
}

/**
 * The wall's facts as chips. Given the wall's routes too, it adds how many of
 * them the signed-in climber has done, once that's at least one.
 */
export function FactChips({ facts, routes }: { facts: string[]; routes?: ShownRoute[] }) {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const climbed = new Set(useClimbedRoutes().data?.map((c) => c.climb_uuid));
  const done = routes?.filter((r) => climbed.has(r.uuid)).length ?? 0;
  const green = Difficulty[0][dark ? 'dark' : 'light'];
  return (
    <View style={styles.chips}>
      {facts.map((fact) => (
        <View key={fact} style={[styles.chip, { backgroundColor: theme.backgroundElement }]}>
          <AppText type="small">{fact}</AppText>
        </View>
      ))}
      {routes && done ? (
        <View style={[styles.chip, styles.mine, { backgroundColor: green.bg }]}>
          <Ionicons name="checkmark" size={14} color={green.text} />
          <AppText type="small" style={[styles.mineText, { color: green.text }]}>
            {`${done} of ${routes.length} climbed`}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const BAND_LABELS = {
  yds: ['5.7 and under', '5.8 to 5.9', '5.10', '5.11 and up'],
  vscale: ['V0 to V2', 'V3 to V5', 'V6 to V8', 'V9 and up'],
};

/**
 * The wall's routes by difficulty as one bar split into colors, easiest first,
 * as along the bottom of Home's wall cards.
 */
export function GradeBar({ routes }: { routes: ShownRoute[] }) {
  const counts = [0, 0, 0, 0];
  for (const r of routes) {
    const band = difficultyBand(r.grade);
    if (band != null) counts[band] += 1;
  }
  if (!counts.some(Boolean)) return null;
  return (
    <View
      accessible
      accessibilityLabel={`Grades: ${counts.map((count, i) => `${count} ${Difficulty[i].name}`).join(', ')}`}
      style={styles.bar}>
      {counts.map((count, band) =>
        count ? <View key={Difficulty[band].name} style={[styles.barPart, { flex: count, backgroundColor: Difficulty[band].bar }]} /> : null,
      )}
    </View>
  );
}

/** How many routes fall in each difficulty band, as a small bar chart. Only their grades are read. */
export function GradeSpread({ routes }: { routes: { grade: Grade | null }[] }) {
  const theme = useTheme();
  const counts = [0, 0, 0, 0];
  let boulders = 0;
  for (const r of routes) {
    const band = difficultyBand(r.grade);
    if (band == null) continue;
    counts[band] += 1;
    if (r.grade?.system === 'vscale') boulders += 1;
  }
  const graded = counts.reduce((a, b) => a + b, 0);
  if (!graded) return null;
  const labels = boulders > graded / 2 ? BAND_LABELS.vscale : BAND_LABELS.yds;
  const most = Math.max(...counts);
  return (
    <View
      accessible
      accessibilityLabel={`Grades: ${counts.map((count, i) => `${count} ${Difficulty[i].name}`).join(', ')}`}
      style={styles.spread}>
      {counts.map((count, i) => (
        <View key={labels[i]} style={styles.spreadRow}>
          <AppText type="small" color="textSecondary" style={styles.spreadLabel}>
            {labels[i]}
          </AppText>
          <View style={[styles.spreadTrack, { backgroundColor: theme.backgroundElement }]}>
            <View style={[styles.spreadBar, { width: `${(100 * count) / most}%`, backgroundColor: Difficulty[i].bar }]} />
          </View>
          <AppText type="small" color="textSecondary" style={styles.spreadCount}>
            {count}
          </AppText>
        </View>
      ))}
    </View>
  );
}

/** Where the wall is, like "Logan Canyon, Utah". */
export function placeName(area: Pick<Area, 'path'> | null | undefined): string | null {
  const parent = area?.path.at(-1)?.name;
  if (!area || !parent) return null;
  const state = area.path[1]?.name;
  return state && state !== parent ? `${parent}, ${state}` : parent;
}

export function RoundButton({
  icon,
  label,
  onPress,
  disabled,
  onModel,
  size = 40,
  spin,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** Dark glass, for buttons that float over the model. */
  onModel?: boolean;
  size?: number;
  /** On the web the icon turns and the button grows under the mouse, like the moderator's Settings gear. Off elsewhere. */
  spin?: boolean;
}) {
  const theme = useTheme();
  const look = onModel
    ? { backgroundColor: OnModel.background }
    : { backgroundColor: theme.background, borderColor: theme.border, borderWidth: StyleSheet.hairlineWidth };
  const iconColor = onModel ? OnModel.text : theme.text;
  if (spin) {
    return (
      <MotionPressable
        role="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        hitSlop={6}
        press={PRESS.round}
        grow={1.1}
        shadow="0 5px 14px rgba(0, 0, 0, 0.35)"
        radius={size / 2}
        style={({ hovered }) => [
          styles.round,
          { width: size, height: size, borderRadius: size / 2 },
          look,
          hovered && onModel && styles.glassHover,
          disabled && styles.disabled,
        ]}>
        {({ hover }) => (
          <Animated.View style={{ transform: [{ rotate: hover.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '150deg'] }) }] }}>
            <Ionicons name={icon} size={Math.round(size * 0.55)} color={iconColor} />
          </Animated.View>
        )}
      </MotionPressable>
    );
  }
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.round,
        { width: size, height: size, borderRadius: size / 2 },
        look,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <Ionicons name={icon} size={Math.round(size * 0.55)} color={iconColor} />
    </Pressable>
  );
}

/** A labeled button in dark glass, for controls that float over the model. */
export function GlassButton({
  icon,
  label,
  onPress,
  active,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  /** The mode this button turns on is on: drawn light, with dark words. */
  active?: boolean;
}) {
  return (
    <Pressable
      role="button"
      aria-pressed={active}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.glass, active && styles.glassActive, pressed && styles.pressed]}>
      <Ionicons name={icon} size={16} color={active ? Colors.light.text : OnModel.text} />
      <AppText type="small" style={[styles.glassText, active && styles.glassActiveText]}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** The wall's routes, left to right. A route picked elsewhere scrolls into view. */
export function RouteList({
  routes,
  selected,
  onPress,
  linesKnown,
  header,
  contentContainerStyle,
}: {
  routes: ShownRoute[];
  selected: Uuid | null;
  onPress: (uuid: Uuid) => void;
  linesKnown: boolean;
  header?: ReactElement;
  contentContainerStyle?: StyleProp<ViewStyle>;
}) {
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
    list.current?.scrollToIndex({ index, viewPosition: 0.5 });
  }, [index, selected]);

  return (
    <FlatList
      ref={list}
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
        setTimeout(() => list.current?.scrollToIndex({ index: failed, viewPosition: 0.5 }), 250);
      }}
      ListHeaderComponent={header}
      renderItem={({ item }) => (
        <RouteRow
          route={item}
          selected={item.uuid === selected}
          onPress={onPress}
          linesKnown={linesKnown}
          climbed={climbed.has(item.uuid)}
          saved={saved.has(item.uuid)}
        />
      )}
      contentContainerStyle={contentContainerStyle}
    />
  );
}

/** A row counts as on screen once it's almost fully visible. */
const VIEWABILITY = { itemVisiblePercentThreshold: 90 };

function RouteRow({
  route,
  selected,
  onPress,
  linesKnown,
  climbed,
  saved,
}: {
  route: ShownRoute;
  selected: boolean;
  onPress: (uuid: Uuid) => void;
  linesKnown: boolean;
  climbed: boolean;
  saved: boolean;
}) {
  const theme = useTheme();
  const status = route.line ? 'In 3D' : linesKnown ? 'Not drawn yet' : null;
  const details = [disciplineText(route.disciplines), status].filter(Boolean).join(' · ');
  return (
    <Pressable
      role="button"
      accessibilityState={{ selected }}
      accessibilityLabel={[`${route.number}. ${route.name}`, route.grade?.text ?? 'no grade', status?.toLowerCase(), climbed && 'climbed', saved && 'saved']
        .filter(Boolean)
        .join(', ')}
      onPress={() => onPress(route.uuid)}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: theme.border },
        (selected || pressed) && { backgroundColor: theme.backgroundElement },
      ]}>
      {selected ? (
        <View
          style={[styles.selectedBar, { backgroundColor: route.color === UngradedLine ? theme.text : route.color }]}
        />
      ) : null}
      {/* Faded rather than hidden, so a route outside the filters keeps its place and number. */}
      <View style={[styles.rowContent, route.dimmed && !selected && styles.dimmed]}>
        <NumberBadge route={route} linesKnown={linesKnown} />
        <View style={styles.rowText}>
          <AppText numberOfLines={1} style={styles.rowTitle}>
            {route.name}
          </AppText>
          <AppText type="small" color="textSecondary" numberOfLines={1}>
            {details}
          </AppText>
        </View>
        {climbed ? <Ionicons name="checkmark-circle" size={20} color={Difficulty[0].bar} /> : null}
        {saved ? <Ionicons name="bookmark" size={18} color={theme.accent} /> : null}
        <GradePill grade={route.grade} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  number: { borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  numberText: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  dashed: { borderStyle: 'dashed' },
  pill: { minWidth: 52, paddingHorizontal: Spacing.two, paddingVertical: Spacing.half, borderRadius: 6, alignItems: 'center' },
  pillLarge: { minWidth: 64, paddingVertical: Spacing.one },
  pillText: { fontSize: 15, lineHeight: 20, fontWeight: '700', fontVariant: ['tabular-nums'] },
  pillTextLarge: { fontSize: 17, lineHeight: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one + Spacing.half },
  chip: { paddingHorizontal: Spacing.two + Spacing.half, paddingVertical: Spacing.half, borderRadius: 12 },
  bar: { flexDirection: 'row', gap: 3 },
  barPart: { height: 6, borderRadius: 3 },
  mine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  mineText: { fontWeight: '700' },
  spread: { gap: Spacing.one },
  spreadRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  spreadLabel: { width: 104 },
  spreadTrack: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  spreadBar: { height: '100%', borderRadius: 4 },
  spreadCount: { width: 20, textAlign: 'right', fontVariant: ['tabular-nums'] },
  round: { alignItems: 'center', justifyContent: 'center' },
  // Brighter glass under the mouse.
  glassHover: { backgroundColor: 'rgba(48, 50, 56, 0.92)' },
  glass: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + Spacing.half,
    paddingHorizontal: Spacing.three - Spacing.one,
    borderRadius: 18,
    backgroundColor: OnModel.background,
  },
  glassText: { color: OnModel.text, fontWeight: '600' },
  glassActive: { backgroundColor: OnModel.text },
  glassActiveText: { color: Colors.light.text },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.35 },
  row: {
    minHeight: TapTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  selectedBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  rowContent: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  dimmed: { opacity: 0.45 },
  rowText: { flex: 1 },
  rowTitle: { fontWeight: '600' },
});
