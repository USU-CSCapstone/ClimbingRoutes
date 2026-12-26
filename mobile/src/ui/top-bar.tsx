import { type Href, router, useNavigation } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing, TapTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { BackButton } from '@/ui/components';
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
 * The top of a page: the round Back button, then the page's title once its big
 * title has scrolled away, with a hairline under it from then on.
 *
 * Back returns to the page before this one. With no page before it, as when it
 * was opened from a link, Back goes to `up` instead. A page inside a flow of
 * its own, like a scan, passes `onBack` to say what leaving means there.
 */
export function TopBar({
  title,
  scrollY,
  up,
  onBack,
  right,
  width = MaxContentWidth,
  lively,
}: {
  title?: string;
  scrollY?: Animated.Value;
  /** Where Back goes when there's no page to go back to. There's no Back button without this or `onBack`. */
  up?: Href;
  onBack?: () => void;
  /** What sits at the right end, like Close. */
  right?: ReactNode;
  /** The width of the page's column, which the bar lines up with on a wide screen. */
  width?: number;
  /** Back grows and nudges under the mouse, as on the moderator's Settings (#84). */
  lively?: boolean;
}) {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const navigation = useNavigation();
  const shown = scrollY
    ? scrollY.interpolate({ inputRange: [TITLE_GONE - 24, TITLE_GONE], outputRange: [0, 1], extrapolate: 'clamp' })
    : 1;

  function back() {
    if (onBack) return onBack();
    // Read when Back is pressed, not while drawing: a page that has only just opened still sees the stack as it
    // was before it. Only this page's own stack counts. The tabs could go "back" too, to the last tab, which
    // isn't what Back means here.
    if ((navigation.getState()?.index ?? 0) > 0) navigation.goBack();
    else if (up) router.replace(up);
  }

  return (
    <View style={[styles.bar, { paddingTop: safe.top + Spacing.two, backgroundColor: theme.background }]}>
      <View style={[styles.row, { maxWidth: width }]}>
        {up || onBack ? <BackButton onPress={back} lively={lively} /> : null}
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
    width: '100%',
    alignSelf: 'center',
    minHeight: TapTarget,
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
