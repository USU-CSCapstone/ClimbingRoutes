import { type Href, router, useNavigation } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { contentWidth, IconButton } from '@/ui/components';
import { NATIVE_DRIVER } from '@/ui/kit';
import { AppText } from '@/ui/text';

/** How far a page scrolls before its title moves up into the bar. */
const TITLE_GONE = 56;

/** The scroll position a page's TopBar follows. Spread `onScroll` onto the page's Animated list. */
export function usePageScroll() {
  const [scrollY] = useState(() => new Animated.Value(0));
  const [onScroll] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: NATIVE_DRIVER }),
  );
  return { scrollY, onScroll, scrollEventThrottle: 16 };
}

/**
 * Where a page's Back goes: back in this page's own stack, or to `up` when
 * there's nowhere to go back to, as when the page was opened from a link.
 * `back` is undefined when there's neither, so no Back button shows.
 */
export function useBack(up?: Href): (() => void) | undefined {
  // Only this page's own stack counts: the tabs could also go "back", to the last tab, which isn't what Back means here.
  const navigation = useNavigation();
  const canGoBack = (navigation.getState()?.index ?? 0) > 0;
  if (canGoBack) return () => navigation.goBack();
  if (up) return () => router.replace(up);
  return undefined;
}

/**
 * The top of a page: a round back button, then the page's title once its big
 * title has scrolled away, with a hairline under it from then on. With nowhere
 * to go back to, as when the page was opened from a link, Back goes to `up`.
 */
export function TopBar({
  title,
  scrollY,
  up,
  right,
}: {
  title?: string;
  scrollY?: Animated.Value;
  /** Where Back goes when there's no page to go back to. No Back button without one or the other. */
  up?: Href;
  right?: ReactNode;
}) {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const back = useBack(up);
  const shown = scrollY
    ? scrollY.interpolate({ inputRange: [TITLE_GONE - 24, TITLE_GONE], outputRange: [0, 1], extrapolate: 'clamp' })
    : 1;
  return (
    <View style={[styles.bar, { paddingTop: safe.top + Spacing.two, backgroundColor: theme.background }]}>
      <View style={styles.row}>
        {back ? <IconButton icon="chevron-back" label="Back" onPress={back} /> : null}
        <Animated.View style={[styles.title, { opacity: shown }]}>
          {title ? (
            <AppText numberOfLines={1} style={styles.titleText}>
              {title}
            </AppText>
          ) : null}
        </Animated.View>
        {right}
      </View>
      <Animated.View style={[styles.hairline, { backgroundColor: theme.border, opacity: shown }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { zIndex: 1 },
  // Lined up with the page's content, which keeps to a readable width on wide screens.
  row: {
    ...contentWidth,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - Spacing.one,
    paddingHorizontal: Spacing.three,
    marginBottom: Spacing.two,
  },
  title: { flex: 1 },
  titleText: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
  hairline: { height: StyleSheet.hairlineWidth },
});
