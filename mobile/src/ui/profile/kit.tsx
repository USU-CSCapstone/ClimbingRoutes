// Small pieces the Profile tab's parts share.
import Ionicons from '@expo/vector-icons/Ionicons';
import { type ComponentProps, type ReactNode, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { Difficulty, Spacing, TapTarget } from '@/constants/theme';
import type { DifficultyBand } from '@/core/grades';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { MotionPressable, usePointerHover } from '@/ui/motion';
import { AppText } from '@/ui/text';

export { useDebounced } from '@/hooks/use-debounced';

export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Width for the moderator band and account forms. */
export const WIDE = 700;
/** The page's side margin. */
export const GUTTER = Spacing.three;

/** A soft background and a readable text color in one of the four difficulty colors, for this theme. */
export function useTint(band: DifficultyBand): { bg: string; text: string } {
  const dark = useColorScheme() === 'dark';
  return Difficulty[band][dark ? 'dark' : 'light'];
}

/** A small rounded label, like "Published" or "Not used", in a difficulty color. */
export function Chip({ band, icon, label }: { band: DifficultyBand; icon?: IconName; label: string }) {
  const tint = useTint(band);
  return (
    <View style={[styles.chip, { backgroundColor: tint.bg }]}>
      {icon ? <Ionicons name={icon} size={14} color={tint.text} /> : null}
      <AppText style={[styles.chipText, { color: tint.text }]}>{label}</AppText>
    </View>
  );
}

/** A compact rounded button that opens something, like "3D". */
export function PillButton({ icon, label, hint, onPress }: { icon?: IconName; label: string; hint: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <MotionPressable
      kind="choice"
      role="link"
      accessibilityLabel={hint}
      onPress={onPress}
      style={[styles.pill, { backgroundColor: theme.backgroundElement }]}>
      {icon ? <Ionicons name={icon} size={18} color={theme.accent} /> : null}
      <AppText style={[styles.pillText, { color: theme.accent }]}>{label}</AppText>
    </MotionPressable>
  );
}

/** A spinner with room around it, for a list that's still loading. */
export function Busy() {
  const theme = useTheme();
  return (
    <View style={styles.busy}>
      <ActivityIndicator size="large" color={theme.text} />
    </View>
  );
}

export function EmptyAction({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <MotionPressable role="button" kind="button" onPress={onPress}
      style={({ hovered }) => [styles.emptyButton, { backgroundColor: hovered ? theme.backgroundElement : theme.sage }]}>
      <Ionicons name={icon} size={18} color={theme.pine} />
      <AppText color="pine" style={{ fontSize: 15, fontWeight: '700' }}>{label}</AppText>
    </MotionPressable>
  );
}

/** What a tab shows before there's anything in it, or when it couldn't load. */
export function Empty({ icon, title, detail, children }: { icon: IconName; title: string; detail: string; children?: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: theme.backgroundElement }]}>
        <Ionicons name={icon} size={26} color={theme.textSecondary} />
      </View>
      <AppText type="heading" style={styles.center}>
        {title}
      </AppText>
      <AppText color="textSecondary" style={styles.center}>
        {detail}
      </AppText>
      {children ? <View style={styles.emptyAction}>{children}</View> : null}
    </View>
  );
}

/** A text box with an icon in front and, optionally, something at its end. A password box gets a show/hide eye. */
export function Field({
  icon,
  end,
  secret,
  focusedDefault,
  ...input
}: TextInputProps & { icon: IconName; end?: ReactNode; secret?: boolean; focusedDefault?: boolean }) {
  const theme = useTheme();
  const { hovered, pointerProps } = usePointerHover();
  const [focused, setFocused] = useState(Boolean(focusedDefault));
  const [shown, setShown] = useState(false);
  return (
    <View
      {...pointerProps}
      style={[
        styles.field,
        { backgroundColor: focused ? theme.background : theme.backgroundElement, borderColor: focused ? theme.accent : hovered ? theme.textSecondary : 'transparent' },
      ]}>
      <Ionicons name={icon} size={20} color={focused || hovered ? theme.accent : theme.textSecondary} />
      <TextInput
        accessibilityLabel={input.placeholder}
        placeholderTextColor={theme.textSecondary}
        autoCapitalize="none"
        autoCorrect={false}
        {...input}
        secureTextEntry={secret ? !shown : undefined}
        onFocus={(e) => {
          setFocused(true);
          input.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          input.onBlur?.(e);
        }}
        style={[styles.input, { color: theme.text }]}
      />
      {secret ? (
        <MotionPressable
          kind="icon"
          role="button"
          accessibilityLabel={shown ? 'Hide password' : 'Show password'}
          onPress={() => setShown((s) => !s)}
          style={styles.reveal}>
          <Ionicons name={shown ? 'eye-off-outline' : 'eye-outline'} size={22} color={theme.textSecondary} />
        </MotionPressable>
      ) : (
        end
      )}
    </View>
  );
}

/** The line under a text box: a rule, a problem, or good news. */
export function Help({ tone = 'plain', children }: { tone?: 'plain' | 'good' | 'bad'; children: string }) {
  const theme = useTheme();
  const good = useTint(0);
  const color = tone === 'good' ? good.text : tone === 'bad' ? theme.danger : theme.textSecondary;
  return (
    <AppText
      role={tone === 'bad' ? 'alert' : tone === 'good' ? 'status' : undefined}
      accessibilityLiveRegion={tone === 'plain' ? 'none' : 'polite'}
      style={[styles.help, { color }, tone === 'good' && styles.bold]}>
      {children}
    </AppText>
  );
}

const styles = StyleSheet.create({
  chip: { height: 24, flexDirection: 'row', alignItems: 'center', gap: Spacing.one, paddingHorizontal: Spacing.two + 1, borderRadius: 12 },
  chipText: { fontSize: 13, lineHeight: 18, fontWeight: '700' },
  pill: { minHeight: TapTarget, flexDirection: 'row', alignItems: 'center', gap: Spacing.one + Spacing.half, paddingHorizontal: Spacing.three - Spacing.one, borderRadius: 18 },
  pillText: { fontSize: 15, lineHeight: 20, fontWeight: '700' },
  busy: { paddingVertical: Spacing.five + Spacing.four, alignItems: 'center' },
  empty: { alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.four, paddingTop: Spacing.five, paddingBottom: Spacing.four },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.one },
  emptyButton: { borderRadius: 10, flexDirection: 'row', minHeight: TapTarget, gap: Spacing.two, alignItems: 'center', justifyContent: 'center' },
  emptyAction: { width: '100%', maxWidth: 250, marginTop: Spacing.two },
  center: { textAlign: 'center' },
  reveal: { minHeight: TapTarget, width: TapTarget, marginRight: -Spacing.three, alignItems: 'center', justifyContent: 'center' },
  field: {
    minHeight: TapTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: 14,
    borderWidth: 2,
  },
  // No browser focus ring on the web: the box's own border shows the focus. ('none' isn't in React Native's types.)
  input: { flex: 1, minHeight: TapTarget, minWidth: 0, fontSize: 18, paddingVertical: Spacing.two, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
  help: { fontSize: 13, lineHeight: 17, paddingHorizontal: Spacing.one, marginTop: -Spacing.one },
  bold: { fontWeight: '600' },
});
