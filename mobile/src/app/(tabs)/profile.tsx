import type { Session } from '@supabase/supabase-js';
import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Animated, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { monthAndYear } from '@/core/days';
import { useProfile, useSession } from '@/data/auth';
import { supabaseConfigured } from '@/data/supabase';
import { useGuideLayout } from '@/hooks/use-guide-layout';
import { useTheme } from '@/hooks/use-theme';
import { Loading, Message } from '@/ui/components';
import { SHEET_OVERLAP } from '@/ui/home/hero';
import { NATIVE_DRIVER } from '@/ui/kit';
import { Busy, GUTTER, WIDE } from '@/ui/profile/kit';
import { Logbook } from '@/ui/profile/logbook';
import { ModeratorDashboard, useModeratorTabs } from '@/ui/profile/moderator-dashboard';
import { SignedOut } from '@/ui/profile/signed-out';
import { ProfileTop } from '@/ui/profile/top';
import { ActionButton } from '@/ui/scan/controls';
import { AppText } from '@/ui/text';

/** Moderators keep the work queue in place of a personal logbook. */
export default function ProfileScreen() {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const screen = useGuideLayout();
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
      <View style={{ height: screen.wide ? 0 : safe.top }} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Animated.ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.grow, { paddingBottom: screen.navInset }]}>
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

  if (profile && !moderator && !error) {
    return (
      <Logbook userId={session.user.id} profile={profile} name={name} action="Settings"
        onEdit={() => router.push('/settings' as Href)} />
    );
  }

  const body = (
    <>
      {error ? (
        <View style={styles.notice}>
          <AppText color="danger">{error.message}</AppText>
          <ActionButton icon="refresh" label="Try again" onPress={() => refetch()} />
        </View>
      ) : null}
      {/* Which page this is depends on the account, so wait for it rather than show the wrong one. If it can't load, the notice above is all. */}
      {moderator ? <ModeratorDashboard userId={session.user.id} tab={tabs.tab} wide={wide} /> : error ? null : <Busy />}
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
