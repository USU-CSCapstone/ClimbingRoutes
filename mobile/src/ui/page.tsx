import type { Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Animated, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CloseButton, PageTitle } from '@/ui/components';
import { Headline } from '@/ui/kit';
import { TopBar, usePageScroll } from '@/ui/top-bar';

/**
 * A plain page, as most of the app's are: the top bar with the round Back, the
 * big title, then its content in one scrolling column. The title moves up into
 * the bar once it has scrolled away.
 *
 * A page that starts a flow of its own, like a scan, has nothing to go back to,
 * so it gets `onClose` instead: the round × at the top right.
 */
export function Page({
  title,
  up,
  onBack,
  onClose,
  width = MaxContentWidth,
  gap = Spacing.three,
  serif = false,
  children,
}: {
  title: string;
  /** Where Back goes when there's no page to go back to, as when this one was opened from a link. */
  up?: Href;
  /** What Back does, in place of going back a page. */
  onBack?: () => void;
  onClose?: () => void;
  /** The column's width on a wide screen. */
  width?: number;
  /** The space between the page's parts. */
  gap?: number;
  serif?: boolean;
  children: ReactNode;
}) {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const { scrollY, onScroll, scrollEventThrottle } = usePageScroll();
  return (
    <KeyboardAvoidingView style={[styles.page, { backgroundColor: theme.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar
        title={title}
        scrollY={scrollY}
        up={up}
        onBack={onBack}
        right={onClose ? <CloseButton onPress={onClose} /> : undefined}
        width={width}
      />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={scrollEventThrottle}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { maxWidth: width, gap, paddingBottom: Spacing.five + safe.bottom }]}>
        {serif ? <Headline>{title}</Headline> : <PageTitle>{title}</PageTitle>}
        {children}
      </Animated.ScrollView>
    </KeyboardAvoidingView>
  );
}

/** The frame of a page that doesn't scroll as one column, like a list or a set of cards: just the top bar over its content. */
export function PageFrame({
  title,
  up,
  onBack,
  onClose,
  children,
}: {
  /** Shown in the bar, for a page whose content has no big title of its own. */
  title?: string;
  up?: Href;
  onBack?: () => void;
  onClose?: () => void;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.page, { backgroundColor: theme.background }]}>
      <TopBar title={title} up={up} onBack={onBack} right={onClose ? <CloseButton onPress={onClose} /> : undefined} />
      {children}
    </View>
  );
}

/** The big title for a `PageFrame`'s page, in the page's column. */
export function PageHeading({ children }: { children: string }) {
  return (
    <View style={styles.heading}>
      <PageTitle>{children}</PageTitle>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  heading: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: Spacing.three, paddingTop: Spacing.one },
  content: { width: '100%', alignSelf: 'center', paddingHorizontal: Spacing.three, paddingTop: Spacing.one },
});
