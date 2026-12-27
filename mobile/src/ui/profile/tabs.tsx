import { Animated, StyleSheet, View } from 'react-native';

import { Guide, Spacing, TapTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Display, NO_CLICK_FOCUS } from '@/ui/home/kit';
import { MotionPressable } from '@/ui/motion';
import { GUTTER } from '@/ui/profile/kit';
import { AppText } from '@/ui/text';

export type ProfileTab = 'climbed' | 'saved' | 'scans';

const TABS: { key: ProfileTab; label: string }[] = [
  { key: 'saved', label: 'Saved' },
  { key: 'climbed', label: 'Climbed' },
  { key: 'scans', label: 'Scans' },
];

/** Let the choices wrap when a large font or route count needs more room. */
export function ProfileTabs({
  value,
  counts,
  onChange,
  guest,
}: {
  value: ProfileTab;
  guest?: boolean;
  counts: Record<ProfileTab, number | undefined>;
  onChange: (tab: ProfileTab) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.bar, { backgroundColor: theme.backgroundElement }]}>
      <View role="tablist" style={styles.row}>
        {TABS.filter((item) => !guest || item.key !== 'scans').map(({ key, label }) => {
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
              style={({ hovered }) => [styles.tab, hovered && { backgroundColor: theme.raised }, on && styles.picked]}>
              {({ hovered, by }) => {
                const color = on ? Guide.white : hovered ? theme.accent : theme.text;
                return (
                  <>
                    <Display style={[styles.label, { color }]}>{label}</Display>
                    {count == null ? null : (
                      <Animated.View style={{ transform: [{ translateY: by(-2) }, { scale: by(1.06, 1) }] }}>
                        <AppText style={[styles.count, { color: on ? Guide.lime : color }]}>{count}</AppText>
                      </Animated.View>
                    )}
                  </>
                );
              }}
            </MotionPressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { marginHorizontal: GUTTER, borderRadius: 36, padding: Spacing.one },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  tab: { flexGrow: 1, minHeight: TapTarget, borderRadius: 32, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingHorizontal: Spacing.two, gap: Spacing.one },
  picked: { backgroundColor: Guide.ink },
  label: { fontSize: 15, lineHeight: 21, letterSpacing: -0.35 },
  count: { fontSize: 14, lineHeight: 21, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
