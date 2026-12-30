// The pieces every Settings page is made of: a labeled group of rows, the row
// itself, and a two- or three-way choice.
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing, TapTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { tap } from '@/ui/haptics';
import { Headline, NO_CLICK_FOCUS } from '@/ui/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import type { IconName } from '@/ui/profile/kit';
import { AppText } from '@/ui/text';

/** The page's side margin. */
export const GUTTER = Spacing.three;

/** A titled block of rows on one rounded panel. */
export function Group({ label, children }: { label?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.group}>
      {label ? <Headline style={styles.groupLabel}>{label}</Headline> : null}
      <View style={[styles.panel, { backgroundColor: theme.raised, borderColor: theme.border }]}>{children}</View>
    </View>
  );
}

/**
 * One setting. With `onPress` it's a button, with a chevron unless it has a
 * control of its own. `value` is what it's set to now, shown before the
 * chevron. `end` is a control at the right: a switch or a choice. `below` is a
 * control too wide for that, placed under the words.
 */
export function Row({
  icon,
  title,
  detail,
  value,
  end,
  below,
  onPress,
  danger,
  first,
}: {
  icon: IconName;
  title: string;
  detail?: string;
  value?: string;
  end?: ReactNode;
  below?: ReactNode;
  onPress?: () => void;
  danger?: boolean;
  /** No line above it: the first row of its group. */
  first?: boolean;
}) {
  const theme = useTheme();
  const color = danger ? theme.danger : theme.pine;
  const content = (
    <>
      <View style={styles.rowTop}>
        <View style={[styles.tile, { backgroundColor: theme.sage }]}>
          <Ionicons name={icon} size={19} color={color} />
        </View>
        <View style={styles.words}>
          <AppText style={[styles.title, { color: danger ? theme.danger : theme.text }]}>{title}</AppText>
          {detail ? (
            <AppText style={styles.detail} color="textSecondary">
              {detail}
            </AppText>
          ) : null}
        </View>
        {value ? (
          <AppText type="small" color="textSecondary" numberOfLines={1} style={styles.value}>
            {value}
          </AppText>
        ) : null}
        {end}
        {onPress && !end ? (
          <HoverShift x={4}>
            <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
          </HoverShift>
        ) : null}
      </View>
      {below ? <View style={styles.below}>{below}</View> : null}
    </>
  );
  const line = first ? null : { borderTopWidth: 1, borderTopColor: theme.border };
  if (!onPress) return <View style={[styles.row, line]}>{content}</View>;
  return (
    <MotionPressable
      role="button"
      onPress={onPress}
      {...NO_CLICK_FOCUS}
      kind="row"
      style={({ hovered, pressed }) => [
        styles.row,
        line,
        hovered && { backgroundColor: theme.sage },
        pressed && { backgroundColor: theme.border },
      ]}>
      {content}
    </MotionPressable>
  );
}

export { Toggle } from '@/ui/settings/toggle';

/** A choice between a few options, all visible at once. */
export function Choice<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** What's being chosen, for screen readers. */
  label: string;
}) {
  const theme = useTheme();
  return (
    <View role="radiogroup" accessibilityLabel={label} style={[styles.choice, { backgroundColor: theme.backgroundElement }]}>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <MotionPressable
            key={option.value}
            kind="custom"
            role="radio"
            aria-checked={on}
            onPress={() => {
              if (on) return;
              tap();
              onChange(option.value);
            }}
            {...NO_CLICK_FOCUS}
            style={({ hovered }) => [
              styles.option,
              hovered && { backgroundColor: theme.border },
              on && { backgroundColor: theme.raised, borderWidth: 1, borderColor: theme.border },
            ]}>
            <AppText numberOfLines={1} adjustsFontSizeToFit style={[styles.optionText, { color: on ? theme.pine : theme.textSecondary }]}>
              {option.label}
            </AppText>
          </MotionPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.two },
  groupLabel: { fontSize: 22, lineHeight: 29, letterSpacing: -0.4 },
  panel: { borderWidth: 1, borderRadius: 15, overflow: 'hidden' },
  row: { minHeight: 60, justifyContent: 'center', paddingHorizontal: Spacing.three - Spacing.half, paddingVertical: Spacing.two + 1 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three - Spacing.one },
  tile: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, minWidth: 0 },
  title: { fontSize: 15, lineHeight: 21, fontWeight: '700' },
  detail: { fontSize: 13, lineHeight: 17 },
  value: { flexShrink: 1, maxWidth: '45%' },
  below: { marginTop: Spacing.two },
  choice: { flexDirection: 'row', maxWidth: 420, width: '100%', borderRadius: 11, padding: 3 },
  option: { flex: 1, minHeight: TapTarget, paddingHorizontal: Spacing.one, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  optionText: { fontSize: 14, lineHeight: 18, fontWeight: '700' },
});
