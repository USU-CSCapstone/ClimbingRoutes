import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { Redirect } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Animated, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Difficulty, Spacing, TapTarget } from '@/constants/theme';
import { useSession, useSignOut } from '@/data/auth';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { Loading } from '@/ui/components';
import { Headline, NO_CLICK_FOCUS } from '@/ui/kit';
import { MotionPressable, PRESS } from '@/ui/motion';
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
  useShowsScans,
} from '@/ui/settings/sections';
import { AppText } from '@/ui/text';
import { TopBar } from '@/ui/top-bar';

const ITEM_RADIUS = 12;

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
  const [deleting, setDeleting] = useState(false);
  const scans = useShowsScans();
  return (
    <SettingsScreen title="Settings" up="/(tabs)/profile">
      <ProfileCard onEdit={() => openSettings('profile')} />
      <AccountRows />
      <PreferencesRows />
      {scans ? <ScansRows /> : null}
      <PrivacyLegalRows />
      <MoreRows />
      <Ending onDelete={() => setDeleting(true)} />
      {deleting ? <DeleteAccount onClose={() => setDeleting(false)} /> : null}
    </SettingsScreen>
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
  const signOut = useSignOut();
  const [chosen, setChosen] = useState<Section>('profile');
  const scans = useShowsScans();
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/(tabs)/profile" />;

  const sections = scans ? SECTIONS : SECTIONS.filter((s) => s.key !== 'scans');
  // A section that isn't offered falls back to the first.
  const section = sections.find((s) => s.key === chosen) ?? sections[0];
  const picked = section.key;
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
        <ScrollView style={[styles.side, { borderRightColor: theme.border }]} contentContainerStyle={styles.sideContent}>
          <Headline style={styles.sideTitle}>Settings</Headline>
          <View role="tablist" style={styles.items}>
            {sections.map(({ key, icon, label }) => (
              <Item key={key} icon={icon} label={label} on={key === picked} onPress={() => setChosen(key)} />
            ))}
          </View>
          <View style={styles.sideEnd}>
            {signOut.error ? <AppText role="alert" color="danger">{signOut.error.message}</AppText> : null}
            <Item
              icon="log-out-outline"
              label={signOut.isPending ? 'Signing out…' : 'Sign out'}
              busy={signOut.isPending}
              leaving
              onPress={() => signOut.mutate()}
            />
            {version ? (
              <AppText style={styles.version} color="textSecondary">
                Climbing Routes {version}
              </AppText>
            ) : null}
          </View>
        </ScrollView>
        <ScrollView key={picked} style={styles.flex} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.pane}>
          <View>
            <Headline style={styles.paneTitle}>{section.label}</Headline>
            <AppText color="textSecondary">{section.lead}</AppText>
          </View>
          {panes[picked]}
        </ScrollView>
      </View>
    </View>
  );
}

function Heading({ children }: { children: string }) {
  return <Headline style={styles.heading}>{children}</Headline>;
}

/**
 * A section in the side list, or Sign out. An unselected section
 * slides right under the mouse with a light shadow and its icon nudges, and
 * Sign out (`leaving`) turns red with its arrow sliding out.
 */
function Item({
  icon,
  label,
  on,
  busy,
  leaving,
  onPress,
}: {
  icon: IconName;
  label: string;
  on?: boolean;
  busy?: boolean;
  leaving?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const red = Difficulty[3][useColorScheme() === 'dark' ? 'dark' : 'light'];
  const moves = !on && !busy;
  return (
    <MotionPressable
      kind="custom"
      role={on == null ? 'button' : 'tab'}
      disabled={busy}
      aria-busy={busy}
      aria-selected={on}
      onPress={onPress}
      {...NO_CLICK_FOCUS}
      press={PRESS.row}
      slide={moves && !leaving ? 3 : 0}
      shadow={moves && !leaving ? '0 3px 10px rgba(0, 0, 0, 0.07)' : undefined}
      radius={ITEM_RADIUS}
      style={({ hovered, pressed }) => [
        styles.item,
        (on || pressed) && { backgroundColor: theme.sage },
        moves && hovered && !pressed && { backgroundColor: leaving ? red.bg : `${theme.backgroundElement}99` },
      ]}>
      {({ hovered, by }) => {
        const color = moves && hovered && leaving ? red.text : on ? theme.pine : theme.text;
        const nudge = moves ? (leaving ? [{ translateX: by(5) }] : [{ scale: by(1.1, 1) }]) : [];
        return (
          <>
            <Animated.View style={{ transform: nudge }}>
              <Ionicons name={icon} size={20} color={color} />
            </Animated.View>
            <AppText numberOfLines={1} style={[styles.itemText, { color }]}>
              {label}
            </AppText>
          </>
        );
      }}
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wide: { flex: 1, flexDirection: 'row' },
  side: { flexGrow: 0, width: 294, borderRightWidth: StyleSheet.hairlineWidth },
  sideContent: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.four },
  sideTitle: { fontSize: 30, lineHeight: 34, letterSpacing: -1, paddingHorizontal: Spacing.two + Spacing.half, marginBottom: Spacing.three },
  items: { gap: Spacing.one },
  sideEnd: { marginTop: Spacing.four, gap: Spacing.one },
  item: { minHeight: TapTarget, borderRadius: ITEM_RADIUS, flexDirection: 'row', alignItems: 'center', gap: Spacing.three - Spacing.one, paddingHorizontal: Spacing.three - Spacing.one },
  itemText: { flex: 1, fontSize: 15, fontWeight: '700' },
  version: { fontSize: 13, lineHeight: 17, paddingHorizontal: Spacing.three - Spacing.one, paddingTop: Spacing.two },
  pane: { width: '100%', maxWidth: 780, alignSelf: 'center', paddingHorizontal: Spacing.five + Spacing.two, paddingTop: Spacing.two, paddingBottom: Spacing.four + Spacing.one, gap: Spacing.four },
  paneTitle: { fontSize: 34, lineHeight: 44, letterSpacing: -1.1 },
  // Forms read better at the width they have on a phone.
  narrow: { width: '100%', maxWidth: 560, gap: Spacing.three },
  heading: { fontSize: 19, lineHeight: 24, letterSpacing: -0.4, marginTop: Spacing.two, marginBottom: -Spacing.one },
});
