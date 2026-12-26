import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, router } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing, TapTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Button } from '@/ui/components';
import { tap } from '@/ui/haptics';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { AppText } from '@/ui/text';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** A screen of the scan flow for a wall: /scan/<wall>, or /scan/<wall>/<step>, with any search params. */
export function scanHref(
  wall: string,
  step?: 'guide' | 'prepare' | 'camera' | 'upload' | 'review',
  params?: Record<string, string>,
): Href {
  const pathname = step ? `/scan/${wall}/${step}` : `/scan/${wall}`;
  return (params ? { pathname, params } : pathname) as Href;
}

/**
 * Leaves the scan flow from any of its screens: back to the flow's first screen,
 * then dismissing it, which closes the full-screen stack. The router runs the two
 * in order.
 */
export function closeScan() {
  router.dismissAll();
  router.dismiss();
}

/**
 * A full-width button. The primary one is ink, as across the app. The others
 * are soft gray, or the page's own color with `onCard`, for a button that sits
 * on a gray card and would vanish into it.
 */
export function ActionButton({
  label,
  icon,
  onPress,
  primary,
  onCard,
  disabled,
  busy,
}: {
  label: string;
  icon?: IconName;
  onPress?: () => void;
  primary?: boolean;
  onCard?: boolean;
  disabled?: boolean;
  busy?: boolean;
}) {
  return (
    <Button
      label={label}
      icon={icon}
      variant={primary ? 'primary' : onCard ? 'onCard' : 'secondary'}
      onPress={onPress}
      disabled={disabled}
      busy={busy}
    />
  );
}

/** One answer to a question, shown as a row that stays highlighted once picked. */
export function Choice({
  label,
  detail,
  icon,
  selected,
  onPress,
}: {
  label: string;
  detail?: string;
  icon?: IconName;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <MotionPressable
      kind="row"
      role="radio"
      aria-checked={selected}
      onPress={() => {
        if (selected) return;
        tap();
        onPress();
      }}
      style={({ hovered }) => [
        styles.choice,
        { backgroundColor: theme.backgroundElement, borderColor: selected ? theme.text : 'transparent' },
        hovered && !selected && { borderColor: theme.border },
      ]}>
      {icon ? <Ionicons name={icon} size={24} color={theme.text} /> : null}
      <View style={styles.choiceText}>
        <AppText style={styles.choiceLabel}>{label}</AppText>
        {detail ? (
          <AppText type="small" color="textSecondary">
            {detail}
          </AppText>
        ) : null}
      </View>
      <HoverShift scale={1.12}>
        <Ionicons
          name={selected ? 'checkmark-circle' : 'ellipse-outline'}
          size={24}
          color={selected ? theme.text : theme.textSecondary}
        />
      </HoverShift>
    </MotionPressable>
  );
}

/** A question heading with its answers below. */
export function Question({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.question}>
      <AppText type="heading">{title}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  choice: {
    minHeight: TapTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: 20,
    borderWidth: 2,
  },
  choiceText: { flex: 1, gap: Spacing.half },
  choiceLabel: { fontWeight: '700' },
  question: { gap: Spacing.two },
});
