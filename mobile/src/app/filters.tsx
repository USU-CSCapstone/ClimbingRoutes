import Ionicons from '@expo/vector-icons/Ionicons';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing, TapTarget } from '@/constants/theme';
import {
  DISTANCES_MILES,
  FILTER_TYPES,
  type GradeRange,
  hasFilters,
  rangesInUse,
  rangeText,
} from '@/core/filters';
import { V_STEPS, YDS_STEPS } from '@/core/grades';
import { distanceText } from '@/core/units';
import { clearFilters, setFilters, useFilters } from '@/data/filters';
import { useUserLocation } from '@/data/location';
import { usePreferences } from '@/data/preferences';
import { useTheme } from '@/hooks/use-theme';
import { Button, contentWidth, disciplineLabel, Section } from '@/ui/components';
import { tap } from '@/ui/haptics';
import { Display } from '@/ui/kit';
import { MotionPressable } from '@/ui/motion';
import { backOr } from '@/ui/nav';
import { AppText } from '@/ui/text';

type Steps = { label: string; value: number }[];

const YDS_PRESETS: { label: string; range: GradeRange }[] = [
  { label: '5.7 and under', range: { min: 0, max: 7 } },
  { label: '5.8 to 5.9', range: { min: 8, max: 9 } },
  { label: '5.10', range: { min: 10, max: 10.75 } },
  { label: '5.11', range: { min: 11, max: 11.75 } },
  { label: '5.12', range: { min: 12, max: 12.75 } },
  { label: '5.13 and up', range: { min: 13, max: 15.75 } },
];

const V_PRESETS: { label: string; range: GradeRange }[] = [
  { label: 'V2 and under', range: { min: -1, max: 2 } },
  { label: 'V3 to V5', range: { min: 3, max: 5 } },
  { label: 'V6 to V8', range: { min: 6, max: 8 } },
  { label: 'V9 and up', range: { min: 9, max: 17 } },
];

/**
 * Edits the route filters. Changes apply straight away, so the screen
 * underneath updates while the sheet is open.
 */
export default function FiltersScreen() {
  const filters = useFilters();
  const { units } = usePreferences();
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const { problem, loading } = useUserLocation();
  const ranges = rangesInUse(filters);
  const showYds = filters.types.length === 0 || filters.types.some((t) => t !== 'boulder');
  const showV = filters.types.length === 0 || filters.types.includes('boulder');

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: safe.top }]}>
      <View style={styles.header}>
        <Display style={styles.title}>Filters</Display>
        {hasFilters(filters) ? (
          <Button
            label="Clear all"
            onPress={() => {
              tap();
              clearFilters();
            }}
            variant="secondary"
            size="small"
          />
        ) : null}
        <Button label="Done" onPress={() => backOr('/search')} size="small" />
      </View>
      <ScrollView contentContainerStyle={styles.page}>
        <Section label="Type">
          <View style={styles.wrap}>
            {FILTER_TYPES.map((type) => {
              const on = filters.types.includes(type);
              return (
                <Choice
                  key={type}
                  multiple
                  label={disciplineLabel(type)}
                  on={on}
                  onPress={() =>
                    setFilters({
                      ...filters,
                      types: on ? filters.types.filter((t) => t !== type) : [...filters.types, type],
                    })
                  }
                />
              );
            })}
          </View>
          <AppText type="small" color="textSecondary">
            {filters.types.length === 0 ? 'Showing every type.' : 'Routes of any picked type show.'}
          </AppText>
        </Section>

        {showYds ? (
          <GradeSection
            label="Route grade"
            steps={YDS_STEPS}
            presets={YDS_PRESETS}
            range={ranges.yds}
            onChange={(yds) => setFilters({ ...filters, yds })}
          />
        ) : null}
        {showV ? (
          <GradeSection
            label="Boulder grade"
            steps={V_STEPS}
            presets={V_PRESETS}
            range={ranges.vscale}
            onChange={(vscale) => setFilters({ ...filters, vscale })}
          />
        ) : null}

        <Section label="Distance from you">
          <View role="radiogroup" accessibilityLabel="Distance from you" style={styles.wrap}>
            <Choice
              label="Any"
              on={filters.withinMiles == null}
              onPress={() => setFilters({ ...filters, withinMiles: null })}
            />
            {DISTANCES_MILES.map((miles) => (
              <Choice
                key={miles}
                label={distanceText(miles, units)}
                on={filters.withinMiles === miles}
                onPress={() => setFilters({ ...filters, withinMiles: miles })}
              />
            ))}
          </View>
          <AppText type="small" color="textSecondary">
            {problem ?? (loading ? 'Finding your location…' : 'Applies to walls and routes, not whole regions.')}
          </AppText>
        </Section>
      </ScrollView>
    </View>
  );
}

/** A grade range: quick picks, then From and To for anything else. */
function GradeSection({
  label,
  steps,
  presets,
  range,
  onChange,
}: {
  label: string;
  steps: Steps;
  presets: { label: string; range: GradeRange }[];
  range: GradeRange | null;
  onChange: (range: GradeRange | null) => void;
}) {
  const first = steps[0].value;
  const last = steps[steps.length - 1].value;
  const min = range?.min ?? first;
  const max = range?.max ?? last;
  const at = (value: number) => Math.max(0, steps.findIndex((s) => s.value === value));

  /** The whole scale is the same as no filter. */
  const set = (next: GradeRange) => onChange(next.min <= first && next.max >= last ? null : next);
  const moveMin = (by: number) => {
    const value = steps[at(min) + by]?.value ?? min;
    set({ min: value, max: Math.max(max, value) });
  };
  const moveMax = (by: number) => {
    const value = steps[at(max) + by]?.value ?? max;
    set({ min: Math.min(min, value), max: value });
  };

  return (
    <Section label={label}>
      <View role="radiogroup" accessibilityLabel={label} style={styles.wrap}>
        <Choice label="Any" on={!range} onPress={() => onChange(null)} />
        {presets.map((p) => (
          <Choice
            key={p.label}
            label={p.label}
            on={range?.min === p.range.min && range?.max === p.range.max}
            onPress={() => set(p.range)}
          />
        ))}
      </View>
      <View style={styles.steppers}>
        <Stepper
          label="From"
          value={steps[at(min)].label}
          onDown={min > first ? () => moveMin(-1) : null}
          onUp={min < last ? () => moveMin(1) : null}
        />
        <Stepper
          label="To"
          value={steps[at(max)].label}
          onDown={max > first ? () => moveMax(-1) : null}
          onUp={max < last ? () => moveMax(1) : null}
        />
      </View>
      <AppText type="small" color="textSecondary">
        {range ? rangeText(steps, range) : 'Any grade'}
      </AppText>
    </Section>
  );
}

function Stepper({
  label,
  value,
  onDown,
  onUp,
}: {
  label: string;
  value: string;
  onDown: (() => void) | null;
  onUp: (() => void) | null;
}) {
  const theme = useTheme();
  const button = (icon: 'remove' | 'add', onPress: (() => void) | null, name: string) => (
    <MotionPressable
      kind="icon"
      role="button"
      accessibilityLabel={`${label} ${name}`}
      disabled={!onPress}
      onPress={() => {
        if (!onPress) return;
        tap();
        onPress();
      }}
      style={styles.stepTarget}>
      <View style={[styles.stepButton, { backgroundColor: onPress ? theme.backgroundElement : theme.raised }]}>
        <Ionicons name={icon} size={22} color={onPress ? theme.text : theme.textSecondary} />
      </View>
    </MotionPressable>
  );
  return (
    <View style={styles.stepper}>
      <AppText type="small" color="textSecondary">
        {label}
      </AppText>
      <View style={styles.stepRow}>
        {button('remove', onDown, 'easier')}
        <AppText accessibilityLiveRegion="polite" style={styles.stepValue}>{value}</AppText>
        {button('add', onUp, 'harder')}
      </View>
    </View>
  );
}

function Choice({ label, on, onPress, multiple }: { label: string; on: boolean; onPress: () => void; multiple?: boolean }) {
  const theme = useTheme();
  return (
    <MotionPressable
      kind="choice"
      role={multiple ? 'checkbox' : 'radio'}
      aria-checked={on}
      onPress={() => {
        if (on && !multiple) return;
        tap();
        onPress();
      }}
      style={styles.target}>
      <View style={[styles.choice, { backgroundColor: on ? theme.text : theme.backgroundElement }]}>
        <AppText type="small" style={[styles.choiceText, { color: on ? theme.background : theme.text }]}>
          {label}
        </AppText>
      </View>
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    ...contentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three - Spacing.one,
  },
  title: { flex: 1, fontSize: 30, lineHeight: 36, letterSpacing: -0.8 },
  page: {
    ...contentWidth,
    padding: Spacing.three,
    gap: Spacing.five,
    paddingBottom: Spacing.five,
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.two, marginTop: Spacing.one },
  target: { minHeight: TapTarget, justifyContent: 'center', borderRadius: 20 },
  choice: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: 20,
  },
  choiceText: { fontWeight: '600' },
  steppers: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, marginTop: Spacing.two },
  stepper: { flexGrow: 1, flexBasis: 154, gap: Spacing.one },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  stepTarget: { height: TapTarget, width: 44, justifyContent: 'center', borderRadius: 22 },
  stepButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  stepValue: { flex: 1, textAlign: 'center', fontWeight: '700', fontVariant: ['tabular-nums'] },
});
