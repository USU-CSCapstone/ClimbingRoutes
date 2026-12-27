import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Guide, Spacing, TapTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { NO_CLICK_FOCUS } from '@/ui/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { AppText } from '@/ui/text';

type Icon = ComponentProps<typeof Ionicons>['name'];
const links: Record<string, [string, Icon, Icon]> = {
  index: ['/', 'home-outline', 'home'],
  '(explore)': ['/explore', 'compass-outline', 'compass'],
  '(map)': ['/map', 'navigate-outline', 'navigate'],
  '(search)': ['/search', 'search-outline', 'search'],
  profile: ['/profile', 'person-outline', 'person'],
};

/** Let the navigator reserve room for the dock, including the device's bottom inset. */
export function GuideNav({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const theme = useTheme();
  return (
    <View role="navigation" style={[styles.bar, {
      backgroundColor: theme.background, paddingBottom: Math.max(insets.bottom, Spacing.three - Spacing.half),
      paddingHorizontal: Math.max(insets.left, insets.right, Spacing.two),
    }]}>
      <View style={[styles.row, { backgroundColor: theme.raised, borderColor: theme.border }]}>
        {state.routes.map((route, index) => {
          const active = index === state.index;
          const title = descriptors[route.key].options.title ?? route.name;
          const [href, idle, picked] = links[route.name];
          const color = active ? Guide.lime : theme.text;
          return (
            <MotionPressable
              key={route.key}
              kind="choice"
              role="link"
              accessibilityLabel={title}
              aria-current={active ? 'page' : undefined}
              accessibilityState={{ selected: active }}
              {...(Platform.OS === 'web' ? { href } : {})}
              {...NO_CLICK_FOCUS}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              onPress={(event) => {
                if (Platform.OS === 'web') {
                  if (('button' in event && event.button !== 0) || ('ctrlKey' in event && event.ctrlKey) ||
                      ('metaKey' in event && event.metaKey) || ('shiftKey' in event && event.shiftKey) ||
                      ('altKey' in event && event.altKey)) return;
                  event.preventDefault();
                }
                const press = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!active && !press.defaultPrevented) navigateToTab(route.key);
              }}
              style={({ hovered, pressed }) => [
                styles.link, route.name === '(map)' && styles.middle,
                (hovered || pressed) && { backgroundColor: theme.backgroundElement },
                active && styles.selected,
              ]}>
              <HoverShift y={-2} scale={1.12}>
                <Ionicons name={active ? picked : idle} size={21} color={color} />
              </HoverShift>
              <AppText numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}
                style={[styles.label, { color: active ? Guide.white : theme.text }]}>{title}</AppText>
            </MotionPressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { alignItems: 'center', paddingTop: Spacing.two },
  row: {
    width: '100%', maxWidth: 530, flexDirection: 'row', padding: Spacing.one + 1, borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 50, boxShadow: Guide.shadow,
  },
  link: { flex: 1, minHeight: TapTarget + Spacing.half, alignItems: 'center', justifyContent: 'center', borderRadius: 36, gap: Spacing.one },
  middle: { flex: 1.14 },
  selected: { backgroundColor: Guide.forest },
  label: { fontSize: 11.5, lineHeight: 15, fontWeight: '700', letterSpacing: -0.2 },
});
