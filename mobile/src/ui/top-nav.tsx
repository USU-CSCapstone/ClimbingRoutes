import Ionicons from '@expo/vector-icons/Ionicons';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { router, usePathname } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { type ComponentProps, type ComponentRef, useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, StyleSheet, type TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Guide, Spacing, TapTarget } from '@/constants/theme';
import { useProfile } from '@/data/auth';
import { islandGap, useGuideLayout } from '@/hooks/use-guide-layout';
import { useTheme } from '@/hooks/use-theme';
import { SearchField, useGuideSearch } from '@/ui/guide/search-field';
import { tap } from '@/ui/haptics';
import { Fade, NO_CLICK_FOCUS } from '@/ui/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { AppText } from '@/ui/text';

type Icon = ComponentProps<typeof Ionicons>['name'];
const links: Record<string, [string, Icon]> = {
  index: ['/', 'home-outline'],
  '(explore)': ['/explore', 'compass-outline'],
  '(map)': ['/map', 'navigate-outline'],
  '(search)': ['/search', 'search-outline'],
  profile: ['/profile', 'person-outline'],
};

function Brand() {
  const theme = useTheme();
  const { wide, width } = useGuideLayout();
  return (
    <MotionPressable kind="link" role="link" accessibilityLabel="Climbing Routes home" onPress={() => router.navigate('/')} style={styles.brand}>
      <Svg width={wide ? 40 : 32} height={24} viewBox="0 0 57 38">
        <Path fill={theme.accent} d="M0 35 22 3h10L10 35Zm17 0L38 3h9L27 35Zm17 0L47 15l10 20H46l-1-5-3 5Z" />
      </Svg>
      <AppText style={[styles.brandName, wide && width >= 1100 && { fontSize: 22 }]}>Climbing Routes</AppText>
    </MotionPressable>
  );
}

function Shortcut() {
  const theme = useTheme();
  const moderator = useProfile().profile?.is_moderator === true;
  return (
    <MotionPressable kind="icon" role="link" accessibilityLabel={moderator ? 'Moderator dashboard' : 'Saved routes'}
      onPress={() => router.navigate(moderator ? '/(tabs)/profile' : '/(tabs)/profile?list=saved')} style={styles.shortcut}>
      {({ hovered }) => <Ionicons name={moderator ? 'shield-outline' : 'bookmark-outline'} size={21} color={hovered ? theme.accent : theme.text} />}
    </MotionPressable>
  );
}

export function HomeBar() {
  const { gutter } = useGuideLayout();
  return (
    <View style={[styles.phoneTop, { paddingLeft: gutter, paddingRight: Math.max(0, gutter - Spacing.three) }]}>
      <Brand />
      <Shortcut />
    </View>
  );
}

function DesktopSearch() {
  const { width } = useGuideLayout();
  const { text, setText } = useGuideSearch();
  const path = usePathname();
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  // The navigator dismisses the keyboard on tab changes. Keep typing in the same field.
  useEffect(() => {
    if (path !== '/search') return;
    const next = requestAnimationFrame(() => {
      field.current?.focus();
    });
    return () => cancelAnimationFrame(next);
  }, [path]);
  function open() {
    if (path === '/search') return;
    router.navigate('/(tabs)/(search)/search');
  }
  return (
    <View style={{ marginLeft: 'auto', width: Math.min(410, width * 0.24), marginRight: width > 1100 ? Spacing.four : Spacing.one }}>
      <SearchField inputRef={field} value={text} onChange={setText} pill onFocus={open} onSubmit={open} />
    </View>
  );
}

export function GuideNav({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const theme = useTheme();
  const { wide, width, gutter } = useGuideLayout();
  const path = usePathname();
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    // Android can move the floating bar above the keyboard, over the results.
    if (Platform.OS === 'web') return;
    const show = Keyboard.addListener('keyboardDidShow', () => setTyping(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  if (!wide && typing && (path === '/search' || path === '/explore')) return null;
  const root = Object.values(links).some(([href]) => href === path);
  const bar = (
    <View role="navigation" style={[styles.bar, {
      borderColor: theme.border,
      paddingHorizontal: Math.max(insets.left, insets.right, wide ? gutter : Spacing.one),
    }, wide ? { backgroundColor: theme.background, borderBottomWidth: 1, paddingTop: insets.top } : [
      styles.island, root && styles.floating,
      { backgroundColor: theme.background + (Platform.OS === 'web' ? 'd9' : 'eb'), marginBottom: islandGap(insets.bottom) },
      Platform.OS === 'web' && ({ backdropFilter: 'blur(16px) saturate(125%)' } as object),
    ]]}>
      {!wide && Platform.OS === 'ios' && isLiquidGlassAvailable() ? (
        <GlassView pointerEvents="none" glassEffectStyle="clear" style={[StyleSheet.absoluteFill, { borderRadius: 14 }]} />
      ) : null}
      {wide ? <View style={{ marginRight: width > 1100 ? width * 0.035 : Spacing.three }}><Brand /></View> : null}
      {state.routes.map((route, index) => {
        if (wide && route.name === '(search)') return <DesktopSearch key={route.key} />;
        const profile = route.name === 'profile';
        const active = index === state.index;
        const title = descriptors[route.key].options.title ?? route.name;
        const [href, icon] = links[route.name];
        const color = active ? theme.accent : theme.text;
        return (
          <MotionPressable
            key={route.key} kind="link" role="link" accessibilityLabel={title}
            aria-current={active ? 'page' : undefined} accessibilityState={{ selected: active }}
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
              if (!active && !press.defaultPrevented) { tap(); navigateToTab(route.key); }
            }}
            style={[styles.link, wide ? [styles.topLink, { marginHorizontal: profile ? 0 : Math.min(18, width * 0.011) }] : styles.bottomLink]}>
            {({ hovered }) => (
              <>
                {!wide || profile ? (
                  <HoverShift y={-1} scale={1.08}>
                    <Ionicons name={icon} size={21} color={hovered ? theme.accent : color} />
                  </HoverShift>
                ) : null}
                <AppText numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}
                  style={[wide ? styles.topLabel : styles.label, { color: hovered ? theme.accent : color }]}>{title}</AppText>
                {active && wide ? <View style={[styles.mark, { backgroundColor: color }]} /> : null}
              </>
            )}
          </MotionPressable>
        );
      })}
    </View>
  );
  if (wide || !root || path === '/map') return bar;
  return (
    <>
      <View pointerEvents="none" style={[styles.foot, { height: TapTarget + islandGap(insets.bottom) + Spacing.three }]}>
        <Fade color={theme.background} stops={[[0, 0], [0.76, 0.45], [1, 0.97]]} />
      </View>
      {bar}
    </>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center' },
  phoneTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 60 },
  brand: { minHeight: TapTarget, flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  brandName: { fontSize: 19, lineHeight: 28, fontWeight: '800', letterSpacing: -0.95 },
  shortcut: { width: TapTarget, minHeight: TapTarget, alignItems: 'center', justifyContent: 'center' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 9 },
  floating: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 10 },
  island: { marginHorizontal: Spacing.three - 4, marginTop: Spacing.one, paddingVertical: 3, borderRadius: 14,
    borderWidth: 1, boxShadow: Guide.shadow },
  link: { minHeight: TapTarget, alignItems: 'center', justifyContent: 'center', gap: Spacing.one },
  topLink: { minHeight: 76, flexDirection: 'row', gap: Spacing.two },
  bottomLink: { flex: 1 },
  topLabel: { fontSize: 15, lineHeight: 21, fontWeight: '600', letterSpacing: -0.25 },
  label: { fontSize: 11.5, lineHeight: 15, fontWeight: '600', letterSpacing: -0.2 },
  mark: { position: 'absolute', left: 0, bottom: 0, right: 0, height: 3 },
});
