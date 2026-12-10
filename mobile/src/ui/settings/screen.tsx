import { type Href, Redirect, Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useSession } from '@/data/auth';
import { useTheme } from '@/hooks/use-theme';
import { Loading } from '@/ui/components';
import { GUTTER } from '@/ui/settings/kit';
import { TopBar } from '@/ui/top-bar';

/**
 * The frame every Settings page shares: the app's own top bar with the round
 * Back button and the page's title, as on the guide's pages, and one scrolling
 * column. The navigator's header isn't used: on an iPhone its Back is a glass
 * button labelled with the page before. `up` is where Back goes when the page
 * was opened from a link. Settings is for a signed-in account, so signed out
 * it goes to the Profile tab, which has the ways in.
 */
export function SettingsScreen({ title, up = '/settings', children }: { title: string; up?: Href; children: ReactNode }) {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const { session, loading } = useSession();
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/(tabs)/profile" />;
  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ headerShown: false, title }} />
      <TopBar title={title} up={up} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.page, { paddingBottom: Spacing.five + safe.bottom }]}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  // One column a thumb can reach down, kept readable on a wide screen.
  page: { flexGrow: 1, width: '100%', maxWidth: 640, alignSelf: 'center', padding: GUTTER, gap: Spacing.four },
});
