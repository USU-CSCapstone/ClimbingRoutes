import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabBarButtonProps, BottomTabBarProps } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { MaxContentWidth, Spacing, TapTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Display, NO_CLICK_FOCUS } from '@/ui/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { AppText } from '@/ui/text';

export type TabIconName = ComponentProps<typeof Ionicons>['name'];

/** From this width a browser window gets the bar across its top in place of a phone's tab bar. Home's wide layout starts here too. */
export const TOP_NAV_FROM = 700;
/** Below this the full-size links don't fit beside the name, so they're drawn a little smaller. */
const ROOMY_FROM = 900;

/** Keep the router's icon, label, link and long press on the compact bar. */
export function BottomTabButton({ onPress, style, children, ...props }: BottomTabBarButtonProps) {
  const theme = useTheme();
  return (
    <MotionPressable
      {...props}
      kind="choice"
      onPress={(event) => {
        if (Platform.OS === 'web' && props.href) {
          // Modified clicks still open a new tab through the browser.
          if (
            ('button' in event && event.button !== 0) ||
            ('ctrlKey' in event && event.ctrlKey) ||
            ('metaKey' in event && event.metaKey) ||
            ('shiftKey' in event && event.shiftKey) ||
            ('altKey' in event && event.altKey)
          ) return;
          event.preventDefault();
        }
        onPress?.(event);
      }}
      style={({ hovered, pressed }) => [style, (hovered || pressed) && { backgroundColor: theme.backgroundElement }]}>
      {children}
    </MotionPressable>
  );
}

/**
 * The tabs in a wide browser window: one bar across the top, with the app's
 * name on the left and the five places on the right, in the same column the
 * pages keep to. A tab bar spread across the bottom of a wide window sat oddly
 * under pages that only fill its middle. `icons` is each tab's icon, by its
 * route name.
 */
export function TopNav({ state, descriptors, emitter, navigateToTab, icons }: BottomTabBarProps & { icons: Record<string, TabIconName> }) {
  const theme = useTheme();
  const roomy = useWindowDimensions().width >= ROOMY_FROM;

  // What pressing a tab does in the stock bar: tell the tab (which takes its stack back to its first page), then switch to it.
  function open(key: string, focused: boolean) {
    const event = emitter.emit({ type: 'tabPress', target: key, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) navigateToTab(key);
  }

  const home = state.routes[0];
  return (
    <View role="navigation" style={[styles.bar, { backgroundColor: theme.background, borderBottomColor: theme.border }]}>
      <View style={styles.row}>
        <MotionPressable kind="link" role="link" accessibilityLabel="Climbing Routes, home" onPress={() => open(home.key, state.index === 0)} {...NO_CLICK_FOCUS} style={styles.brand}>
          <Display style={styles.name}>Climbing Routes</Display>
        </MotionPressable>
        <View style={styles.links}>
          {state.routes.map((route, index) => {
            const focused = index === state.index;
            const color = focused ? theme.text : theme.textSecondary;
            return (
              <MotionPressable
                key={route.key}
                kind="choice"
                role="link"
                accessibilityLabel={descriptors[route.key].options.title ?? route.name}
                aria-current={focused ? 'page' : undefined}
                onPress={() => open(route.key, focused)}
                {...NO_CLICK_FOCUS}
                style={({ hovered, pressed }) => [
                  styles.link,
                  !roomy && styles.linkTight,
                  hovered && { backgroundColor: theme.raised },
                  (focused || pressed) && { backgroundColor: theme.backgroundElement },
                ]}>
                <HoverShift y={-2} scale={1.12}>
                  <Ionicons name={icons[route.name]} size={roomy ? 20 : 18} color={color} />
                </HoverShift>
                <AppText style={[styles.label, !roomy && styles.labelTight, { color }]}>{descriptors[route.key].options.title ?? route.name}</AppText>
              </MotionPressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderBottomWidth: StyleSheet.hairlineWidth },
  row: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  brand: { minHeight: TapTarget, justifyContent: 'center' },
  name: { fontSize: 22, lineHeight: 28, letterSpacing: -0.6 },
  // Pulled out to the column's edge, so the last word lines up with the page under it.
  links: { flexDirection: 'row', alignItems: 'center', gap: Spacing.half, marginRight: -Spacing.three },
  link: { minHeight: TapTarget, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, borderRadius: 22 },
  label: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  linkTight: { gap: 6, paddingHorizontal: Spacing.two + Spacing.half },
  labelTight: { fontSize: 15, lineHeight: 20 },
});
