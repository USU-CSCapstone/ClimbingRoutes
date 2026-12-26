import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { UNKNOWN_SIZE_MINIMUM } from '@/core/scan-plan';
import { useTheme } from '@/hooks/use-theme';
import { PhotoTipsButton } from '@/ui/components';
import { Page } from '@/ui/page';
import { ActionButton, scanHref } from '@/ui/scan/controls';
import { pickPhotos, skippedText } from '@/ui/scan/library';
import { AppText } from '@/ui/text';

/**
 * /scan/<wall>/upload: the upload lane, for photos taken outside the app. It goes
 * straight to picking them, from the phone's library or the computer, then on
 * to review (#52). How to take them is left to the photo tips page
 * (/photo-tips), so this only links there.
 */
export default function UploadScreen() {
  const { wall } = useLocalSearchParams<{ wall: string }>();
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const web = Platform.OS === 'web';

  async function choose() {
    setBusy(true);
    setNote(null);
    try {
      const picked = await pickPhotos(wall, null);
      if (!picked) return;
      if (!picked.scan) {
        setNote(skippedText(picked.skipped));
        return;
      }
      // Replaced rather than pushed, so going back doesn't lead to a second scan.
      const params: Record<string, string> = { scan: picked.scan.id };
      if (picked.skipped) params.skipped = String(picked.skipped);
      router.replace(scanHref(wall, 'review', params));
    } catch (e) {
      setNote(`Couldn't add the photos: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page title={web ? 'Review photos' : 'Upload photos'} up={scanHref(wall)}>
      <AppText>
        {web
          ? 'Choose photos to review here. Closing or reloading this page clears the scan. To upload, select the photos in the phone app.'
          : `Choose photos of this wall from your phone’s library. You can pick them all at once. You’ll need at least ${UNKNOWN_SIZE_MINIMUM}.`}
      </AppText>
      <ActionButton
        label={busy ? 'Adding photos…' : 'Choose photos'}
        icon="images-outline"
        primary
        busy={busy}
        onPress={choose}
      />
      {note ? (
        <AppText role="alert" type="small" color="danger" style={styles.center}>
          {note}
        </AppText>
      ) : null}
      <View style={[styles.tips, { backgroundColor: theme.backgroundElement }]}>
        <View style={styles.tipsHeading}>
          <Ionicons name="bulb-outline" size={22} color={theme.text} />
          <AppText type="heading">For the best model</AppText>
        </View>
        <AppText color="textSecondary">How the photos are taken makes a big difference to the model.</AppText>
        {/* `from` has the tips page's last card lead back here rather than off to find a wall. */}
        <View style={styles.tipsButton}>
          <PhotoTipsButton from="upload" onCard />
        </View>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  tips: { gap: Spacing.two, padding: Spacing.three, borderRadius: 24, marginTop: Spacing.two },
  tipsHeading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  tipsButton: { alignSelf: 'flex-start', marginTop: Spacing.one },
});
