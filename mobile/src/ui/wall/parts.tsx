import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { Colors, Difficulty, Spacing, TapTarget, UngradedLine } from '@/constants/theme';
import { difficultyBand, gradeValue } from '@/core/grades';
import type { Area, Grade } from '@/core/types';
import { useClimbedRoutes } from '@/data/logbook';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { climbCount, disciplineText, Facts } from '@/ui/components';
import { NO_CLICK_FOCUS, OnModel } from '@/ui/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { AppText } from '@/ui/text';
import type { ShownRoute } from '@/ui/wall/types';

export { GradePill } from '@/ui/components';
export { OnModel } from '@/ui/kit';

/** Lines are drawn in their difficulty's color, or white when the grade has no band. */
export function lineColor(grade: Grade | null): string {
  const band = difficultyBand(grade);
  return band == null ? UngradedLine : Difficulty[band].line;
}

/** The route's number on the wall: filled in its line color once drawn, dashed until then. */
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
 * The wall's facts on a line, like "6 sport · 5.5 to 5.10a · 3 in 3D". Given the
 * wall's routes too, a green tag after them says how many the signed-in climber
 * has done, once that's at least one.
 */
export function WallFacts({ facts, routes }: { facts: string[]; routes?: ShownRoute[] }) {
  const dark = useColorScheme() === 'dark';
  const climbed = new Set(useClimbedRoutes().data?.map((c) => c.climb_uuid));
  const done = routes?.filter((r) => climbed.has(r.uuid)).length ?? 0;
  const green = Difficulty[0][dark ? 'dark' : 'light'];
  if (!facts.length && !done) return null;
  return (
    <View style={styles.facts}>
      <Facts facts={facts} />
      {routes && done ? (
        <View style={[styles.mine, { backgroundColor: green.bg }]}>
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
 * in the colors their lines are drawn in, as along the bottom of Home's wall cards.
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
        count ? <View key={Difficulty[band].name} style={[styles.barPart, { flex: count, backgroundColor: Difficulty[band].line }]} /> : null,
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
            <View style={[styles.spreadBar, { width: `${(100 * count) / most}%`, backgroundColor: Difficulty[i].line }]} />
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

/** A labeled button in dark glass, for controls that float over the model. */
export function GlassButton({
  icon,
  label,
  accessibilityLabel,
  onPress,
  active,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
  /** The mode this button turns on is on: drawn light, with dark words. */
  active?: boolean;
}) {
  return (
    <MotionPressable
      kind="choice"
      role="button"
      aria-pressed={active}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      {...NO_CLICK_FOCUS}
      style={styles.glassTarget}>
      <View style={[styles.glass, active && styles.glassActive]}>
        <HoverShift scale={1.12}>
          <Ionicons name={icon} size={16} color={active ? Colors.light.text : OnModel.text} />
        </HoverShift>
        <AppText type="small" style={[styles.glassText, active && styles.glassActiveText]}>
          {label}
        </AppText>
      </View>
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  number: { borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  numberText: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  dashed: { borderStyle: 'dashed' },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.two + Spacing.half, rowGap: Spacing.one + Spacing.half },
  mine: { height: 24, flexDirection: 'row', alignItems: 'center', gap: Spacing.one, paddingHorizontal: Spacing.two + 1, borderRadius: 12 },
  mineText: { fontWeight: '700' },
  bar: { flexDirection: 'row', gap: 3 },
  barPart: { height: 8, borderRadius: 4 },
  spread: { gap: Spacing.one },
  spreadRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  spreadLabel: { width: 104 },
  spreadTrack: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  spreadBar: { height: '100%', borderRadius: 4 },
  spreadCount: { width: 20, textAlign: 'right', fontVariant: ['tabular-nums'] },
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
  glassTarget: { minHeight: TapTarget, justifyContent: 'center', borderRadius: 18 },
});
