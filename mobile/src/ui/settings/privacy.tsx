import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Modal, Platform, Pressable, Share, StyleSheet, View } from 'react-native';

import { Spacing, TapTarget } from '@/constants/theme';
import { logbookCsv } from '@/core/export';
import { useDeleteAccount } from '@/data/account';
import { useProfile } from '@/data/auth';
import { useMyScans } from '@/data/captures';
import { useClimbedRoutes, useSavedRoutes } from '@/data/logbook';
import { setPreference, usePreferences } from '@/data/preferences';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useTheme } from '@/hooks/use-theme';
import { Display } from '@/ui/home/kit';
import { Field, Help } from '@/ui/profile/kit';
import { ActionButton } from '@/ui/scan/controls';
import { Group, Row, Toggle } from '@/ui/settings/kit';
import { AppText } from '@/ui/text';

const FILE_NAME = 'climbing-routes.csv';

/**
 * Privacy settings: who sees the profile (only you), what leaves the phone
 * with a scan, and your data: read what a scan shares, download your routes,
 * or delete the account. `onScanData` opens the page about what a scan shares.
 */
export function PrivacyRows({ onScanData }: { onScanData: () => void }) {
  const preferences = usePreferences();
  const climbed = useClimbedRoutes();
  const saved = useSavedRoutes();
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const phone = Platform.OS !== 'web';

  /** Hands over the climbed and saved routes as a spreadsheet file: a download on the web, the share sheet on a phone. */
  async function download() {
    if (!climbed.data || !saved.data) return setNote({ text: 'Your routes are still loading. Try again in a moment.', bad: true });
    const csv = logbookCsv(climbed.data, saved.data);
    const count = climbed.data.length + saved.data.length;
    try {
      if (Platform.OS === 'web') {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
        link.download = FILE_NAME;
        link.click();
        URL.revokeObjectURL(link.href);
        setNote({ text: `Downloaded ${FILE_NAME}, with ${count === 1 ? '1 route' : `${count} routes`}.` });
      } else {
        await Share.share({ title: 'My Climbing Routes data', message: csv });
        setNote(null);
      }
    } catch (e) {
      setNote({ text: `Couldn't hand over the file: ${e instanceof Error ? e.message : String(e)}`, bad: true });
    }
  }

  return (
    <View style={styles.groups}>
      <Group label="Your profile">
        <Row first icon="eye-off-outline" title="Who can see it" detail="Your climbed and saved routes, your scans and your photo" value="Only you" />
      </Group>

      {phone ? (
        <Group label="Location">
          <Row
            first
            icon="location-outline"
            title="Save where I stood with scans"
            detail="For photos you take in the app. It helps the team place the wall"
            end={<Toggle label="Save where I stood with scans" value={preferences.scanLocation} onChange={(on) => setPreference('scanLocation', on)} />}
          />
          <Row icon="navigate-outline" title="Location access" detail="Used by the distance filter and by scans" value="Phone settings" onPress={() => Linking.openSettings()} />
        </Group>
      ) : null}

      <Group label="Your data">
        <Row first icon="shield-checkmark-outline" title="What a scan shares" detail="Your photos, and where you stood" onPress={onScanData} />
        <Row icon="download-outline" title="Download my data" detail="Your climbed and saved routes, as a file" onPress={download} />
        <Row icon="trash-outline" title="Delete account" danger onPress={() => setDeleting(true)} />
      </Group>
      {note ? <Help tone={note.bad ? 'bad' : 'good'}>{note.text}</Help> : null}

      {deleting ? <DeleteAccount onClose={() => setDeleting(false)} /> : null}
    </View>
  );
}

/**
 * The last step before an account is deleted: what goes, what stays, and a
 * box to type the username into, so it can't happen by a slip of the thumb.
 */
export function DeleteAccount({ onClose }: { onClose: () => void }) {
  const reduce = useReduceMotion();
  const theme = useTheme();
  const { profile } = useProfile();
  const climbed = useClimbedRoutes().data?.length ?? 0;
  const saved = useSavedRoutes().data?.length ?? 0;
  const scans = useMyScans(profile?.id).data?.length ?? 0;
  const deleteAccount = useDeleteAccount();
  const [typed, setTyped] = useState('');
  // An account from before usernames has none to type.
  const word = profile?.username ?? 'delete';
  const ready = typed.trim().toLowerCase() === word && !deleteAccount.isPending;
  const count = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

  function confirm() {
    if (!ready) return;
    deleteAccount.mutate(undefined, {
      onSuccess: () => {
        onClose();
        router.replace('/(tabs)/profile');
      },
    });
  }

  return (
    <Modal visible transparent animationType={reduce === false ? 'fade' : 'none'} onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: theme.background }]}>
          <Display style={styles.sheetTitle}>Delete your account?</Display>
          <View>
            <AppText style={styles.bold}>Deleted for good</AppText>
            <AppText type="small" color="textSecondary">
              {`Your username and photo, your ${count(climbed, 'climbed route', 'climbed routes')}, your ${count(saved, 'saved route', 'saved routes')}, and the history of your ${count(scans, 'scan', 'scans')}.`}
            </AppText>
          </View>
          <View>
            <AppText style={styles.bold}>Kept</AppText>
            <AppText type="small" color="textSecondary">
              Walls already made from your scans stay in the app, without your name on them.
            </AppText>
          </View>
          <Field
            icon="trash-outline"
            value={typed}
            onChangeText={(text) => {
              setTyped(text);
              deleteAccount.reset();
            }}
            placeholder={`Type ${word} to confirm`}
            returnKeyType="done"
            onSubmitEditing={confirm}
          />
          {deleteAccount.error ? <AppText role="alert" color="danger">{deleteAccount.error.message}</AppText> : null}
          <View style={styles.buttons}>
            <View style={styles.flex}>
              <ActionButton label="Cancel" onPress={onClose} disabled={deleteAccount.isPending} />
            </View>
            <View style={styles.flex}>
              <Pressable
                role="button"
                onPress={confirm}
                disabled={!ready}
                aria-busy={deleteAccount.isPending}
                style={({ pressed }) => [styles.danger, { backgroundColor: ready ? theme.danger : theme.border }, pressed && styles.pressed]}>
                <AppText style={[styles.bold, { color: ready ? theme.background : theme.textSecondary }]}>{deleteAccount.isPending ? 'Deleting…' : 'Delete account'}</AppText>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  groups: { gap: Spacing.four },
  backdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: 520, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: Spacing.three + Spacing.one, paddingBottom: Spacing.five, gap: Spacing.three },
  sheetTitle: { fontSize: 24, lineHeight: 28, letterSpacing: -0.7 },
  buttons: { flexDirection: 'row', gap: Spacing.two },
  // Sized like ActionButton, which has no red version.
  danger: { minHeight: TapTarget, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.two },
  pressed: { opacity: 0.8 },
});
