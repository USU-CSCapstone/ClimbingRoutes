import { Redirect, Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useSession } from '@/data/auth';
import { useTheme } from '@/hooks/use-theme';
import { Loading } from '@/ui/components';
import { GUTTER } from '@/ui/settings/kit';

/**
 * The frame every Settings page shares: a header with the page's title and
 * the way back, and one scrolling column. Settings is for a signed-in
 * account, so signed out it goes to the Profile tab, which has the ways in.
 */
export function SettingsScreen({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const { session, loading } = useSession();
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/(tabs)/profile" />;
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title }} />
      <KeyboardAvoidingView style={[styles.flex, { backgroundColor: theme.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.page, { paddingBottom: Spacing.five + safe.bottom }]}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  // One column a thumb can reach down, kept readable on a wide screen.
  page: { flexGrow: 1, width: '100%', maxWidth: 640, alignSelf: 'center', padding: GUTTER, gap: Spacing.four },
});
