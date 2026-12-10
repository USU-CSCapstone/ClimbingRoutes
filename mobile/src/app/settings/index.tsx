import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { Redirect, router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useProfile, useSession, useSignOut } from '@/data/auth';
import { useTheme } from '@/hooks/use-theme';
import { Loading } from '@/ui/components';
import { Display, NO_CLICK_FOCUS } from '@/ui/home/kit';
import type { IconName } from '@/ui/profile/kit';
import { EmailForm, PasswordForm } from '@/ui/settings/account-forms';
import { Downloads } from '@/ui/settings/downloads';
import { EditProfile } from '@/ui/settings/edit-profile';
import { Group } from '@/ui/settings/kit';
import { DeleteAccount, PrivacyRows } from '@/ui/settings/privacy';
import { SettingsScreen } from '@/ui/settings/screen';
import {
  AccountRows,
  CellularRow,
  Ending,
  MoreRows,
  openSettings,
  PreferencesRows,
  PrivacyLegalRows,
  ProfileCard,
  ScansRows,
} from '@/ui/settings/sections';
import { AppText } from '@/ui/text';
import { TopBar } from '@/ui/top-bar';

/** From this width the sections sit in a list down the left with the picked one beside it. */
const WIDE = 860;
/** Wider than any window, so the top bar's Back keeps to the left edge instead of a centered column. */
const FULL_WIDTH = 10000;

/**
 * /settings, opened by the gear on Profile. On a phone it's one page of
 * grouped rows, each a control or the way to its own page. On a wide screen
 * the groups become a list on the left, and the one picked fills the rest.
 */
export default function SettingsIndex() {
  const { width } = useWindowDimensions();
  return width >= WIDE ? <WideSettings /> : <PhoneSettings />;
}

function PhoneSettings() {
  const { profile } = useProfile();
  const [deleting, setDeleting] = useState(false);
  return (
    <SettingsScreen title="Settings" up="/(tabs)/profile">
      <ProfileCard onEdit={() => openSettings('profile')} />
      <AccountRows />
      <PreferencesRows />
      <ScansRows />
      <PrivacyLegalRows />
      <MoreRows />
      {profile?.is_moderator && Platform.OS !== 'web' ? (
        <AppText type="small" color="textSecondary">
          Moderator tools are in the web app. Open it in a browser on a laptop.
        </AppText>
      ) : null}
      {profile?.is_moderator && Platform.OS === 'web' ? <ModeratorLink /> : null}
      <Ending onDelete={() => setDeleting(true)} />
      {deleting ? <DeleteAccount onClose={() => setDeleting(false)} /> : null}
    </SettingsScreen>
  );
}

function ModeratorLink() {
  const theme = useTheme();
  return (
    <Pressable role="link" onPress={() => router.push('/moderate')} {...NO_CLICK_FOCUS} style={[styles.item, { backgroundColor: theme.backgroundElement }]}>
      <Ionicons name="construct-outline" size={20} color={theme.text} />
      <AppText style={styles.itemText}>Moderator tools</AppText>
      <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
    </Pressable>
  );
}

type Section = 'profile' | 'account' | 'preferences' | 'scans' | 'privacy' | 'legal' | 'more';

const SECTIONS: { key: Section; icon: IconName; label: string; lead: string }[] = [
  { key: 'profile', icon: 'person-outline', label: 'Profile', lead: 'Your picture and username.' },
  { key: 'account', icon: 'mail-outline', label: 'Account', lead: 'What you sign in with.' },
  { key: 'preferences', icon: 'options-outline', label: 'Preferences', lead: 'How the app shows things on this device.' },
  { key: 'scans', icon: 'download-outline', label: 'Scans and downloads', lead: 'What’s kept on this device.' },
  { key: 'privacy', icon: 'shield-checkmark-outline', label: 'Privacy', lead: 'Who sees what, and what leaves your device.' },
  { key: 'legal', icon: 'reader-outline', label: 'Legal', lead: 'The privacy policy and the terms.' },
  { key: 'more', icon: 'help-circle-outline', label: 'More', lead: 'Help, and where the data comes from.' },
];

function WideSettings() {
  const theme = useTheme();
  const { session, loading } = useSession();
  const { profile } = useProfile();
  const signOut = useSignOut();
  const [picked, setPicked] = useState<Section>('profile');
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/(tabs)/profile" />;

  const section = SECTIONS.find((s) => s.key === picked) ?? SECTIONS[0];
  const version = Constants.expoConfig?.version;
  const panes: Record<Section, ReactNode> = {
    profile: (
      <View style={styles.narrow}>
        <EditProfile />
      </View>
    ),
    account: (
      <View style={styles.narrow}>
        <Heading>Email</Heading>
        <EmailForm />
        <Heading>Password</Heading>
        <PasswordForm />
      </View>
    ),
    preferences: <PreferencesRows label="On this device" roomy />,
    scans: (
      <>
        {Platform.OS === 'web' ? null : (
          <Group label="Uploads">
            <CellularRow first />
          </Group>
        )}
        <Heading>Downloaded walls</Heading>
        <Downloads />
      </>
    ),
    privacy: <PrivacyRows onScanData={() => openSettings('scan-data')} />,
    legal: <PrivacyLegalRows privacy={false} />,
    more: <MoreRows label="" />,
  };

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      {/* Back sits at the window's left edge here, over the list of sections. */}
      <TopBar up="/(tabs)/profile" width={FULL_WIDTH} />
      <View style={styles.wide}>
        <View style={[styles.side, { borderRightColor: theme.border }]}>
          <Display style={styles.sideTitle}>Settings</Display>
          <View role="tablist" style={styles.items}>
            {SECTIONS.map(({ key, icon, label }) => (
              <Item key={key} icon={icon} label={label} on={key === picked} onPress={() => setPicked(key)} />
            ))}
            {profile?.is_moderator && Platform.OS === 'web' ? (
              <Item icon="construct-outline" label="Moderator tools" onPress={() => router.push('/moderate')} />
            ) : null}
          </View>
          <View style={styles.sideEnd}>
            {signOut.error ? <AppText color="danger">{signOut.error.message}</AppText> : null}
            <Item icon="log-out-outline" label={signOut.isPending ? 'Signing out…' : 'Sign out'} onPress={() => signOut.mutate()} />
            {version ? (
              <AppText style={styles.version} color="textSecondary">
                Climbing Routes {version}
              </AppText>
            ) : null}
          </View>
        </View>
        <ScrollView style={styles.flex} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.pane}>
          <View>
            <Display style={styles.paneTitle}>{section.label}</Display>
            <AppText color="textSecondary">{section.lead}</AppText>
          </View>
          {panes[picked]}
        </ScrollView>
      </View>
    </View>
  );
}

function Heading({ children }: { children: string }) {
  return <Display style={styles.heading}>{children}</Display>;
}

function Item({ icon, label, on, onPress }: { icon: IconName; label: string; on?: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      role={on == null ? 'button' : 'tab'}
      accessibilityState={on == null ? undefined : { selected: on }}
      onPress={onPress}
      {...NO_CLICK_FOCUS}
      style={({ pressed }) => [styles.item, (on || pressed) && { backgroundColor: theme.backgroundElement }]}>
      <Ionicons name={icon} size={20} color={theme.text} />
      <AppText numberOfLines={1} style={styles.itemText}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wide: { flex: 1, flexDirection: 'row' },
  side: { width: 290, borderRightWidth: StyleSheet.hairlineWidth, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.four },
  sideTitle: { fontSize: 30, lineHeight: 34, letterSpacing: -1, paddingHorizontal: Spacing.two + Spacing.half, marginBottom: Spacing.three },
  items: { gap: Spacing.one },
  sideEnd: { marginTop: Spacing.four, gap: Spacing.one },
  item: { minHeight: 48, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: Spacing.three - Spacing.one, paddingHorizontal: Spacing.three - Spacing.one },
  itemText: { flex: 1, fontWeight: '600' },
  version: { fontSize: 13, lineHeight: 17, paddingHorizontal: Spacing.three - Spacing.one, paddingTop: Spacing.two },
  pane: { width: '100%', maxWidth: 820, paddingHorizontal: Spacing.five + Spacing.two, paddingTop: Spacing.two, paddingBottom: Spacing.four + Spacing.one, gap: Spacing.four },
  paneTitle: { fontSize: 26, lineHeight: 30, letterSpacing: -0.8 },
  // Forms read better at the width they have on a phone.
  narrow: { width: '100%', maxWidth: 460, gap: Spacing.three },
  heading: { fontSize: 19, lineHeight: 24, letterSpacing: -0.4, marginTop: Spacing.two, marginBottom: -Spacing.one },
});
