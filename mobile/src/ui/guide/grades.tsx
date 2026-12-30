import { ScrollView, StyleSheet } from 'react-native';

import { Spacing } from '@/constants/theme';
import { type GradeRange } from '@/core/filters';
import { YDS_STEPS } from '@/core/grades';
import { setFilters, useFilters } from '@/data/filters';
import { Chip } from '@/ui/guide/controls';
import { tap } from '@/ui/haptics';

const bands = [
  { label: '5.9 & under', range: { min: 0, max: 9 } },
  { label: '5.10', range: { min: 10, max: 10.75 } },
  { label: '5.11+', range: { min: 11, max: YDS_STEPS[YDS_STEPS.length - 1].value } },
];

export function GradeChoices() {
  const filters = useFilters();
  function apply(yds: GradeRange | null) {
    tap();
    // Keep any distance and discipline choices that work with a roped grade.
    const types = yds ? filters.types.filter((t) => t !== 'boulder') : filters.types;
    setFilters({ ...filters, types, yds, vscale: null });
  }

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      <Chip label="All grades" raised picked={!filters.yds && !filters.vscale} onPress={() => apply(null)} />
      {bands.map(({ label, range }) => (
        <Chip key={label} label={label} raised picked={filters.yds?.min === range.min && filters.yds.max === range.max && !filters.vscale}
          onPress={() => apply(range)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexGrow: 1, gap: Spacing.one, paddingVertical: Spacing.one },
});
