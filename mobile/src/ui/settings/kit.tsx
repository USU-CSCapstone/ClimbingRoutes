// The pieces every Settings page is made of: a labeled group of rows, the row
// itself, and a two- or three-way choice.
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { tap } from '@/ui/haptics';
import { NO_CLICK_FOCUS } from '@/ui/home/kit';
import type { IconName } from '@/ui/profile/kit';
import { AppText } from '@/ui/text';

/** The page's side margin. */
export const GUTTER = Spacing.three;

/** A titled block of rows on one rounded panel. */
export function Group({ label, children }: { label?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.group}>
      {label ? (
        <AppText type="label" color="textSecondary" style={styles.groupLabel}>
          {label}
        </AppText>
      ) : null}
      <View style={[styles.panel, { backgroundColor: theme.backgroundElement }]}>{children}</View>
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
  const color = danger ? theme.danger : theme.text;
  const content = (
    <>
      <View style={styles.rowTop}>
        <View style={[styles.tile, { backgroundColor: theme.background }]}>
          <Ionicons name={icon} size={19} color={color} />
        </View>
        <View style={styles.words}>
          <AppText style={[styles.title, { color }]}>{title}</AppText>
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
        {onPress && !end ? <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} /> : null}
      </View>
      {below ? <View style={styles.below}>{below}</View> : null}
    </>
  );
  const line = first ? null : { borderTopWidth: 1.5, borderTopColor: theme.background };
  if (!onPress) return <View style={[styles.row, line]}>{content}</View>;
  return (
    <Pressable
      role="button"
      onPress={onPress}
      {...NO_CLICK_FOCUS}
      style={({ pressed }) => [styles.row, line, pressed && { backgroundColor: theme.border }]}>
      {content}
    </Pressable>
  );
}

/** A switch in the app's colors, with a tap you can feel. */
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (on: boolean) => void; label: string }) {
  const theme = useTheme();
  return (
    <Switch
      accessibilityLabel={label}
      value={value}
      onValueChange={(on) => {
        tap();
        onChange(on);
      }}
      trackColor={{ false: theme.border, true: theme.accent }}
      thumbColor="#FFFFFF"
      // The web's switch takes its colors from these instead.
      {...{ activeTrackColor: theme.accent, activeThumbColor: '#FFFFFF' }}
    />
  );
}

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
    <View role="radiogroup" accessibilityLabel={label} style={[styles.choice, { backgroundColor: theme.background }]}>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable
            key={option.value}
            role="radio"
            accessibilityState={{ checked: on }}
            onPress={() => {
              if (on) return;
              tap();
              onChange(option.value);
            }}
            {...NO_CLICK_FOCUS}
            style={[styles.option, on && { backgroundColor: theme.text }]}>
            <AppText numberOfLines={1} style={[styles.optionText, { color: on ? theme.background : theme.textSecondary }]}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.two },
  groupLabel: { paddingHorizontal: Spacing.one },
  panel: { borderRadius: 18, overflow: 'hidden' },
  row: { minHeight: 60, justifyContent: 'center', paddingHorizontal: Spacing.three - Spacing.half, paddingVertical: Spacing.two + 1 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three - Spacing.one },
  tile: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, minWidth: 0 },
  title: { fontWeight: '600' },
  detail: { fontSize: 13, lineHeight: 17 },
  value: { flexShrink: 1, maxWidth: '45%' },
  below: { marginTop: Spacing.two, marginLeft: 34 + Spacing.three - Spacing.one },
  choice: { flexDirection: 'row', borderRadius: 11, padding: 3, alignSelf: 'flex-start' },
  option: { height: 32, paddingHorizontal: Spacing.three - Spacing.one, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  optionText: { fontSize: 14, lineHeight: 18, fontWeight: '700' },
});
