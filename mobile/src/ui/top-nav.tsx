import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing, WideContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Display, NO_CLICK_FOCUS } from '@/ui/kit';
import { AppText } from '@/ui/text';

export type TabIconName = ComponentProps<typeof Ionicons>['name'];

/** From this width a browser window gets the bar across its top in place of a phone's tab bar. Home's wide layout starts here too. */
export const TOP_NAV_FROM = 700;

/**
 * The tabs in a wide browser window: one bar across the top, with the app's
 * name on the left and the five places on the right, in the same column Home
 * keeps to. A tab bar spread across the bottom of a wide window sat oddly
 * under pages that only fill its middle. `icons` is each tab's icon, by its
 * route name.
 */
export function TopNav({ state, descriptors, emitter, navigateToTab, icons }: BottomTabBarProps & { icons: Record<string, TabIconName> }) {
  const theme = useTheme();

  // What pressing a tab does in the stock bar: tell the tab (which takes its stack back to its first page), then switch to it.
  function open(key: string, focused: boolean) {
    const event = emitter.emit({ type: 'tabPress', target: key, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) navigateToTab(key);
  }

  const home = state.routes[0];
  return (
    <View role="navigation" style={[styles.bar, { backgroundColor: theme.background, borderBottomColor: theme.border }]}>
      <View style={styles.row}>
        <Pressable role="link" accessibilityLabel="Climbing Routes, home" onPress={() => open(home.key, state.index === 0)} {...NO_CLICK_FOCUS} hitSlop={8}>
          <Display style={styles.name}>Climbing Routes</Display>
        </Pressable>
        <View style={styles.links}>
          {state.routes.map((route, index) => {
            const focused = index === state.index;
            const color = focused ? theme.text : theme.textSecondary;
            return (
              <Pressable
                key={route.key}
                role="link"
                aria-current={focused ? 'page' : undefined}
                onPress={() => open(route.key, focused)}
                {...NO_CLICK_FOCUS}
                style={({ pressed }) => [styles.link, (focused || pressed) && { backgroundColor: theme.backgroundElement }]}>
                <Ionicons name={icons[route.name]} size={18} color={color} />
                <AppText style={[styles.label, { color }]}>{descriptors[route.key].options.title ?? route.name}</AppText>
              </Pressable>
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
    maxWidth: WideContentWidth,
    alignSelf: 'center',
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  name: { fontSize: 20, lineHeight: 26, letterSpacing: -0.6 },
  // Pulled out to the column's edge, so the last word lines up with the page under it.
  links: { flexDirection: 'row', alignItems: 'center', gap: Spacing.half, marginRight: -(Spacing.three - Spacing.one) },
  link: { height: 40, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Spacing.three - Spacing.one, borderRadius: 20 },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
});
