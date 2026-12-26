import { Animated, ScrollView, StyleSheet, View } from 'react-native';

import { Spacing, TapTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Display, NO_CLICK_FOCUS } from '@/ui/home/kit';
import { MotionPressable } from '@/ui/motion';
import { GUTTER } from '@/ui/profile/kit';
import { AppText } from '@/ui/text';

export type ProfileTab = 'climbed' | 'saved' | 'scans';

const TABS: { key: ProfileTab; label: string }[] = [
  { key: 'climbed', label: 'Climbed' },
  { key: 'saved', label: 'Saved' },
  { key: 'scans', label: 'Scans' },
];

/**
 * The Profile tab's three lists, as words with how many are in each beside
 * them: "Climbed (4)". A count is left off until it's known. The row scrolls
 * sideways if big counts ever make it too wide for a small phone.
 */
export function ProfileTabs({
  value,
  counts,
  onChange,
}: {
  value: ProfileTab;
  counts: Record<ProfileTab, number | undefined>;
  onChange: (tab: ProfileTab) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.bar, { borderBottomColor: theme.border }]}>
      <ScrollView role="tablist" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {TABS.map(({ key, label }) => {
          const on = key === value;
          const count = counts[key];
          return (
            <MotionPressable
              kind="custom"
              key={key}
              role="tab"
              aria-selected={on}
              accessibilityLabel={count == null ? label : `${label}, ${count}`}
              onPress={() => onChange(key)}
              {...NO_CLICK_FOCUS}
              style={styles.tab}>
              {({ hovered, by }) => {
                const color = on || hovered ? theme.text : theme.textSecondary;
                return (
                  <>
                    <Display style={[styles.label, { color }]}>{label}</Display>
                    {count == null ? null : (
                      <Animated.View style={{ transform: [{ translateY: by(-2) }, { scale: by(1.06, 1) }] }}>
                        <AppText style={[styles.count, { color }]}>({count})</AppText>
                      </Animated.View>
                    )}
                    {on || hovered ? <View style={[styles.underline, { backgroundColor: on ? theme.text : theme.border }]} /> : null}
                  </>
                );
              }}
            </MotionPressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderBottomWidth: StyleSheet.hairlineWidth },
  row: { paddingHorizontal: GUTTER, gap: Spacing.three + Spacing.half },
  tab: { minHeight: TapTarget, flexDirection: 'row', alignItems: 'center', gap: Spacing.one + 1 },
  label: { fontSize: 20, lineHeight: 26, letterSpacing: -0.5 },
  count: { fontSize: 16, lineHeight: 26, fontWeight: '600', fontVariant: ['tabular-nums'] },
  underline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, borderRadius: 2 },
});
