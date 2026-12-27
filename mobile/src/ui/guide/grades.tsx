import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Guide, Spacing } from '@/constants/theme';
import { type GradeRange } from '@/core/filters';
import { YDS_STEPS } from '@/core/grades';
import { setFilters, useFilters } from '@/data/filters';
import { Chip } from '@/ui/guide/controls';
import { CANYON, TERRAIN } from '@/ui/guide/media';
import { tap } from '@/ui/haptics';
import { CLIP, Display } from '@/ui/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { useHrefs } from '@/ui/nav';

const bands = [
  { label: '5.9 & under', range: { min: 0, max: 9 } },
  { label: '5.10', range: { min: 10, max: 10.75 } },
  { label: '5.11+', range: { min: 11, max: YDS_STEPS[YDS_STEPS.length - 1].value } },
];

export function GradeChoices({ cards = false }: { cards?: boolean }) {
  const filters = useFilters();
  const hrefs = useHrefs();
  function apply(yds: GradeRange | null) {
    tap();
    // Keep any distance and discipline choices that work with a roped grade.
    const types = yds ? filters.types.filter((t) => t !== 'boulder') : filters.types;
    setFilters({ ...filters, types, yds, vscale: null });
    if (cards) router.push(hrefs.area(CANYON.uuid));
  }

  if (cards) {
    return (
      <View style={styles.cards}>
        {bands.map(({ label, range }, i) => (
          <MotionPressable key={label} kind="card" role="link" accessibilityLabel={`Logan Canyon, ${label}`}
            onPress={() => apply(range)} style={[styles.card, { backgroundColor: Guide.grades[i] }]}>
            <Image source={TERRAIN} contentFit="cover" style={[StyleSheet.absoluteFill, styles.relief]} />
            <View style={styles.icons}>
              <Ionicons name="trail-sign-outline" size={22} color={Guide.ink} />
              <HoverShift x={2} y={-2}><Ionicons name="arrow-forward" size={19} color={Guide.ink} style={styles.arrow} /></HoverShift>
            </View>
            <Display style={styles.label}>{label}</Display>
          </MotionPressable>
        ))}
      </View>
    );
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
  cards: { flexDirection: 'row', gap: Spacing.two, minHeight: 116, flexGrow: 1 },
  card: { flex: 1, justifyContent: 'space-between', overflow: CLIP, padding: Spacing.two + Spacing.half, borderRadius: 18 },
  icons: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  relief: { opacity: 0.23 },
  arrow: { transform: [{ rotate: '-45deg' }] },
  label: { fontSize: 15, lineHeight: 21, letterSpacing: -0.6, color: Guide.ink },
  row: { flexGrow: 1, gap: Spacing.one, paddingVertical: Spacing.one },
});
