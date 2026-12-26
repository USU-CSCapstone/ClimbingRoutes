// The groups of rows that make up Settings. The phone's page stacks them all;
// the wide layout shows one at a time beside its list of sections.
import Constants from 'expo-constants';
import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, Pressable, Share, StyleSheet, View } from 'react-native';

import { Spacing, TapTarget } from '@/constants/theme';
import { APP_LINK, REPORT_LINK } from '@/core/config';
import { monthAndYear } from '@/core/days';
import { useProfile, useSession, useSignOut } from '@/data/auth';
import { setPreference, usePreferences } from '@/data/preferences';
import { allowsCellular, setAllowsCellular } from '@/data/uploads';
import { CLIP, Display, Fade, INK, NO_CLICK_FOCUS } from '@/ui/home/kit';
import { MotionPressable, PRESS } from '@/ui/motion';
import { Avatar } from '@/ui/profile/avatar';
import { Help } from '@/ui/profile/kit';
import { ActionButton } from '@/ui/scan/controls';
import { Choice, Group, Row, Toggle } from '@/ui/settings/kit';
import { AppText } from '@/ui/text';
import { WallCut } from '@/ui/tips/art';
import { VIEWER_BACKGROUND } from '@/ui/wall/model-layer';
import { OnModel } from '@/ui/wall/parts';

/** The pages under /settings. */
export type SettingsPage = 'profile' | 'email' | 'password' | 'downloads' | 'privacy' | 'scan-data' | 'route-data';

export function openSettings(page: SettingsPage) {
  router.push(`/settings/${page}` as Href);
}

const CARD_HEIGHT = 96;

/** Who's signed in, on a dark card like the Profile tab's top, with the way to edit it. */
export function ProfileCard({ onEdit }: { onEdit: () => void }) {
  const { session } = useSession();
  const { profile } = useProfile();
  const [width, setWidth] = useState(0);
  const name = profile?.username ?? session?.user.email?.split('@')[0] ?? 'You';
  const joined = profile ? monthAndYear(profile.created_at) : null;
  return (
    <MotionPressable
      press={PRESS.row}
      role="link"
      accessibilityLabel={`${name}. Edit your profile`}
      onPress={onEdit}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      {...NO_CLICK_FOCUS}
      style={({ hovered }) => [styles.card, hovered && styles.hover]}>
      {width ? <WallCut width={width} height={CARD_HEIGHT} picWidth={Math.max(width, 760)} focusX={0.3} focusY={0.4} style={styles.cardPicture} /> : null}
      <Fade
        color={VIEWER_BACKGROUND}
        stops={[
          [0, 0.75],
          [1, 0.75],
        ]}
      />
      <Avatar profile={profile} name={name} size={60} />
      <View style={styles.flex}>
        <Display numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={styles.cardName}>
          {name}
        </Display>
        {joined ? <AppText style={styles.cardJoined}>Joined {joined}</AppText> : null}
      </View>
      <View style={styles.edit}>
        <AppText style={styles.editText}>Edit</AppText>
      </View>
    </MotionPressable>
  );
}

export function AccountRows() {
  const { session } = useSession();
  return (
    <Group label="Account">
      <Row first icon="mail-outline" title="Email" value={session?.user.email ?? ''} onPress={() => openSettings('email')} />
      <Row icon="lock-closed-outline" title="Password" value="Change" onPress={() => openSettings('password')} />
    </Group>
  );
}

/** How the app shows things on this device. Nothing here is sent anywhere. */
export function PreferencesRows({ label = 'Preferences', roomy }: { label?: string; roomy?: boolean }) {
  const preferences = usePreferences();
  const appearance = (
    <Choice
      label="Appearance"
      value={preferences.appearance}
      onChange={(value) => setPreference('appearance', value)}
      options={[
        { value: 'auto', label: 'Auto' },
        { value: 'light', label: 'Light' },
        { value: 'dark', label: 'Dark' },
      ]}
    />
  );
  return (
    <Group label={label}>
      <Row
        first
        icon="resize-outline"
        title="Units"
        detail={roomy ? 'Route lengths, wall sizes and the distance filter' : 'Lengths and distances'}
        end={
          <Choice
            label="Units"
            value={preferences.units}
            onChange={(units) => setPreference('units', units)}
            options={[
              { value: 'feet', label: roomy ? 'Feet and miles' : 'Feet' },
              { value: 'meters', label: roomy ? 'Meters and kilometers' : 'Meters' },
            ]}
          />
        }
      />
      {/* Three choices don't fit beside the word on a phone, so there they go under it. */}
      <Row
        icon="contrast-outline"
        title="Appearance"
        detail={roomy ? 'Auto follows your device' : 'Auto follows your phone'}
        end={roomy ? appearance : undefined}
        below={roomy ? undefined : appearance}
      />
      {/* A browser can't give them, so there's nothing to turn off there. */}
      {Platform.OS === 'web' ? null : (
        <Row
          icon="pulse-outline"
          title="Haptics"
          detail="A tap you can feel when you pick or save"
          end={<Toggle label="Haptics" value={preferences.haptics} onChange={(on) => setPreference('haptics', on)} />}
        />
      )}
    </Group>
  );
}

/** Whether scans upload over cellular. Phones only: the upload queue doesn't run on the web. */
export function CellularRow({ first }: { first?: boolean }) {
  const [cellular, setCellular] = useState(allowsCellular);
  return (
    <Row
      first={first}
      icon="cellular-outline"
      title="Upload over cellular"
      detail={cellular ? 'Scans upload on any connection' : 'Off: scans wait for Wi-Fi (50–200 MB each)'}
      end={
        <Toggle
          label="Upload over cellular"
          value={cellular}
          onChange={(on) => {
            setCellular(on);
            setAllowsCellular(on);
          }}
        />
      }
    />
  );
}

/**
 * Whether Settings shows "Scans and downloads". The moderator account is for
 * reviewing, not climbing, so it has nothing to scan or download. Hidden
 * until the profile is known, so it never shows and then goes.
 */
export function useShowsScans(): boolean {
  const { profile, loading } = useProfile();
  return !loading && profile?.is_moderator !== true;
}

export function ScansRows() {
  const phone = Platform.OS !== 'web';
  return (
    <Group label="Scans and downloads">
      {phone ? <CellularRow first /> : null}
      <Row first={!phone} icon="download-outline" title="Downloaded walls" detail="Kept so they open without signal" onPress={() => openSettings('downloads')} />
    </Group>
  );
}

export function PrivacyLegalRows({ privacy = true }: { privacy?: boolean }) {
  return (
    <Group label={privacy ? 'Privacy and legal' : undefined}>
      {privacy ? (
        <Row first icon="shield-checkmark-outline" title="Privacy settings" detail="Only you see your profile" onPress={() => openSettings('privacy')} />
      ) : null}
      <Row first={!privacy} icon="document-text-outline" title="Privacy policy" onPress={() => router.push('/privacy-policy' as Href)} />
      <Row icon="reader-outline" title="Terms and safety" onPress={() => router.push('/terms' as Href)} />
    </Group>
  );
}

/** The address to share: the app's own once it has one, or wherever the web app is being served from. */
function appLink(): string | null {
  if (APP_LINK) return APP_LINK;
  return Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : null;
}

export function MoreRows({ label = 'More' }: { label?: string }) {
  const [note, setNote] = useState<string | null>(null);
  const link = appLink();

  async function share(url: string) {
    setNote(null);
    try {
      // Just the link, with the app's name where the share sheet has a place for it.
      if (Platform.OS !== 'web') await Share.share({ message: url });
      else if (typeof navigator.share === 'function') await navigator.share({ title: 'Climbing Routes', url });
      else {
        await navigator.clipboard.writeText(url);
        setNote('Link copied. Paste it wherever you like.');
      }
    } catch {
      // Closing the share sheet without picking anything isn't a failure worth mentioning.
    }
  }

  return (
    <View style={styles.block}>
      <Group label={label}>
        {link ? <Row first icon="share-outline" title="Share with friends" detail="Send a link to the app" onPress={() => share(link)} /> : null}
        <Row first={!link} icon="camera-outline" title="Photo tips" onPress={() => router.push('/photo-tips' as Href)} />
        <Row icon="bug-outline" title="Report a problem" detail="Opens the project’s page on GitHub" onPress={() => Linking.openURL(REPORT_LINK)} />
        <Row icon="information-circle-outline" title="Route data" value="OpenBeta" onPress={() => openSettings('route-data')} />
      </Group>
      {note ? <Help tone="good">{note}</Help> : null}
    </View>
  );
}

/** Sign out, with the way to delete the account under it when `onDelete` is given, and the app's version. */
export function Ending({ onDelete }: { onDelete?: () => void }) {
  const signOut = useSignOut();
  const version = Constants.expoConfig?.version;
  return (
    <View style={styles.ending}>
      {signOut.error ? <AppText role="alert" color="danger">{signOut.error.message}</AppText> : null}
      <ActionButton
        icon="log-out-outline"
        busy={signOut.isPending}
        label={signOut.isPending ? 'Signing out…' : 'Sign out'}
        onPress={() => signOut.mutate()}
        disabled={signOut.isPending}
      />
      {onDelete ? (
        <Pressable role="button" onPress={onDelete} style={styles.delete}>
          <AppText color="danger" style={styles.bold}>
            Delete account
          </AppText>
        </Pressable>
      ) : null}
      {version ? (
        <AppText style={styles.version} color="textSecondary">
          Climbing Routes {version}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  bold: { fontWeight: '700' },
  hover: { opacity: 0.9 },
  block: { gap: Spacing.two },
  card: {
    height: CARD_HEIGHT,
    borderRadius: 24,
    overflow: CLIP,
    backgroundColor: VIEWER_BACKGROUND,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - Spacing.half,
    paddingHorizontal: Spacing.three + Spacing.half,
  },
  cardPicture: { position: 'absolute', top: 0, left: 0, opacity: 0.5 },
  cardName: { color: OnModel.text, fontSize: 26, lineHeight: 30, letterSpacing: -0.8 },
  cardJoined: { color: OnModel.muted, fontSize: 15, lineHeight: 20 },
  edit: { height: 38, paddingHorizontal: Spacing.three - Spacing.half, borderRadius: 19, backgroundColor: '#FFFFFF', justifyContent: 'center' },
  editText: { color: INK, fontSize: 15, lineHeight: 20, fontWeight: '700' },
  ending: { gap: Spacing.three, marginTop: Spacing.two },
  delete: { alignSelf: 'center', minHeight: TapTarget, justifyContent: 'center' },
  version: { fontSize: 13, lineHeight: 17, textAlign: 'center' },
});
