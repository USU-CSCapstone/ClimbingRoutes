import type { Session } from '@supabase/supabase-js';
import { type Href, router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Animated, KeyboardAvoidingView, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { monthAndYear } from '@/core/days';
import { useProfile, useSession } from '@/data/auth';
import { supabaseConfigured } from '@/data/supabase';
import { useTheme } from '@/hooks/use-theme';
import { Loading, Message } from '@/ui/components';
import { SHEET_OVERLAP } from '@/ui/home/hero';
import { NATIVE_DRIVER } from '@/ui/kit';
import { Logbook } from '@/ui/profile/logbook';
import { Busy, GUTTER, WIDE } from '@/ui/profile/kit';
import { ModeratorDashboard, useModeratorTabs } from '@/ui/profile/moderator-dashboard';
import { SignedOut } from '@/ui/profile/signed-out';
import { ProfileTop } from '@/ui/profile/top';
import { ActionButton } from '@/ui/scan/controls';
import { AppText } from '@/ui/text';
import { VIEWER_BACKGROUND } from '@/ui/wall/model-layer';

/** Dark kept behind the top of the page on a phone, which is what shows when the page is pulled down. */
const PULL_ROOM = 220;
/**
 * Signed in, the dark top stays put when pulled and the dark shows between it
 * and the sheet, so it reaches past the top's own height. Signed out the whole
 * page still comes down, so the shorter one is enough.
 */
const SIGNED_IN_PULL_ROOM = 520;

/**
 * The Profile tab (#83). Signed in: who you are, then what you've climbed,
 * the routes you've saved and the scans you've sent, as three tabs. The
 * moderator account gets its numbers, as tabs over its lists, instead (#84). Signed
 * out: a temporary logbook and the ways to sign in. Either way the top is dark,
 * like Home's, in both themes.
 */
export default function ProfileScreen() {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const focused = useIsFocused();
  const screen = useWindowDimensions();
  const wide = screen.width >= WIDE;
  const { session, loading } = useSession();
  const [scrollY] = useState(() => new Animated.Value(0));
  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: NATIVE_DRIVER });

  if (!supabaseConfigured || loading) {
    return (
      <View style={[styles.flex, { paddingTop: safe.top }]}>
        {supabaseConfigured ? (
          <Loading />
        ) : (
          <Message title="Accounts aren't set up yet" detail="Add the Supabase project URL and publishable key to src/core/config.ts." />
        )}
      </View>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={[styles.statusStrip, { height: safe.top }]} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {wide ? null : <View pointerEvents="none" style={[styles.pullRoom, { height: session ? SIGNED_IN_PULL_ROOM : PULL_ROOM }]} />}
        <Animated.ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.grow}>
          {session ? (
            <SignedIn session={session} width={screen.width} wide={wide} scrollY={scrollY} />
          ) : (
            <SignedOut width={screen.width} wide={wide} />
          )}
        </Animated.ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function SignedIn({ session, width, wide, scrollY }: { session: Session; width: number; wide: boolean; scrollY: Animated.Value }) {
  const theme = useTheme();
  const { profile, error, refetch } = useProfile();
  const moderator = profile?.is_moderator === true;
  const tabs = useModeratorTabs(session.user.id, moderator);
  // An account from before usernames goes by the start of its email until it picks one.
  const name = profile?.username ?? session.user.email?.split('@')[0] ?? 'You';
  // Pulled down at the top, the dark top stays where it is and only the sheet with the lists comes down.
  const pinned = scrollY.interpolate({ inputRange: [-1, 0], outputRange: [-1, 0], extrapolateRight: 'clamp' });

  const body = (
    <>
      {error ? (
        <View style={styles.notice}>
          <AppText color="danger">{error.message}</AppText>
          <ActionButton icon="refresh" label="Try again" onPress={() => refetch()} />
        </View>
      ) : null}
      {/* Which page this is depends on the account, so wait for it rather than show the wrong one. If it can't load, the notice above is all. */}
      {moderator ? <ModeratorDashboard userId={session.user.id} tab={tabs.tab} wide={wide} /> : profile ? <Logbook userId={session.user.id} wide={wide} /> : error ? null : <Busy />}
    </>
  );
  return (
    <>
      <Animated.View style={wide ? undefined : { transform: [{ translateY: pinned }] }}>
        <ProfileTop
          width={width}
          wide={wide}
          profile={profile}
          name={name}
          // Short month for the moderator: "Since Oct 2026" shares a line with the badge.
          joined={profile ? monthAndYear(profile.created_at, moderator) : null}
          prompt={profile && !profile.username ? 'Pick a username' : undefined}
          moderator={moderator}
          stats={moderator ? tabs.stats : undefined}
          picked={tabs.tab}
          onPick={tabs.pick}
          onAccount={() => router.push('/settings' as Href)}
        />
      </Animated.View>
      {wide ? (
        <View style={[styles.wideBody, { backgroundColor: theme.background }]}>
          <View style={styles.column}>{body}</View>
        </View>
      ) : (
        <View style={[styles.sheet, { backgroundColor: theme.background }]}>{body}</View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
  statusStrip: { backgroundColor: VIEWER_BACKGROUND },
  pullRoom: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: VIEWER_BACKGROUND },
  // Rounded where it rides up over the dark top.
  sheet: {
    flex: 1,
    marginTop: -SHEET_OVERLAP,
    borderTopLeftRadius: SHEET_OVERLAP,
    borderTopRightRadius: SHEET_OVERLAP,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.five,
  },
  wideBody: { flex: 1, paddingTop: Spacing.two, paddingBottom: Spacing.five },
  column: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  notice: { paddingHorizontal: GUTTER, paddingVertical: Spacing.three, gap: Spacing.two },
});
