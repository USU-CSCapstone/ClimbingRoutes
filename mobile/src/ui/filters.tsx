import { type Href, router } from 'expo-router';
import { ScrollView, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Spacing, TapTarget } from '@/constants/theme';
import { filterChips } from '@/core/filters';
import { clearFilters, setFilters, useFilters } from '@/data/filters';
import { useUserLocation } from '@/data/location';
import { usePreferences } from '@/data/preferences';
import { useTheme } from '@/hooks/use-theme';
import { Button, disciplineLabel, IconButton } from '@/ui/components';
import { tap } from '@/ui/haptics';
import { MotionPressable } from '@/ui/motion';
import { AppText } from '@/ui/text';

export function openFilters() {
  router.push('/filters' as Href);
}

/**
 * The Filters button, then a chip for each filter that's set. Tapping a
 * chip's × removes that filter; Clear removes them all.
 */
export function FilterBar({ style, chipsOnly }: { style?: StyleProp<ViewStyle>; chipsOnly?: boolean }) {
  const theme = useTheme();
  const filters = useFilters();
  const { problem } = useUserLocation();
  const { units } = usePreferences();
  const chips = filterChips(filters, disciplineLabel, units);
  const on = chips.length > 0;

  return (
    <View style={style}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        keyboardShouldPersistTaps="handled">
        {chipsOnly ? null : <Button
          icon="options-outline"
          size="small"
          variant={on ? 'primary' : 'secondary'}
          accessibilityLabel={on ? `Filters, ${chips.length} on` : 'Filters'}
          label={on ? `Filters · ${chips.length}` : 'Filters'}
          onPress={openFilters}
        />}
        {chips.map((chip) => (
          <Button
            key={chip.key}
            label={chip.label}
            variant="secondary"
            size="small"
            trailingIcon="close"
            accessibilityLabel={`Remove filter ${chip.label}`}
            onPress={() => {
              tap();
              setFilters(chip.without);
            }}
          />
        ))}
        {chips.length > 1 ? (
          <MotionPressable
            kind="choice"
            role="button"
            onPress={() => {
              tap();
              clearFilters();
            }}
            style={styles.clear}>
            <AppText type="small" style={[styles.chipText, { color: theme.accent }]}>
              Clear
            </AppText>
          </MotionPressable>
        ) : null}
      </ScrollView>
      {problem ? (
        <AppText type="small" color="textSecondary" style={styles.problem}>
          {problem}
        </AppText>
      ) : null}
    </View>
  );
}

/**
 * Filters as one round button, for over the map, where the bar and its chips
 * covered the names under them. A number on it says how many filters are on.
 */
export function FilterButton() {
  const theme = useTheme();
  const { units } = usePreferences();
  const on = filterChips(useFilters(), disciplineLabel, units).length;
  return (
    <View>
      <IconButton icon="options-outline" label={on ? `Filters, ${on} on` : 'Filters'} onPress={openFilters} variant="raised" />
      {on ? (
        <View pointerEvents="none" style={[styles.count, { backgroundColor: theme.text, borderColor: theme.background }]}>
          <AppText style={[styles.countText, { color: theme.background }]}>{on}</AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three },
  chipText: { fontSize: 14.5, lineHeight: 19, fontWeight: '600' },
  clear: { minHeight: TapTarget, justifyContent: 'center', paddingHorizontal: Spacing.one },
  problem: { paddingHorizontal: Spacing.three, paddingTop: Spacing.one },
  count: { position: 'absolute', top: -5, right: -5, minWidth: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  countText: { fontSize: 11, lineHeight: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
