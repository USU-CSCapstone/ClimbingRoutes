import { router, useLocalSearchParams } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { giveUploadConsent, startUpload } from '@/data/uploads';
import { backOr } from '@/ui/nav';
import { Page } from '@/ui/page';
import { ActionButton } from '@/ui/scan/controls';
import { AppText } from '@/ui/text';

const POINTS = [
  'Your photos go to the ClimbingRoutes team, who make them into the wall’s 3D model and then delete them.',
  'Once they’re uploaded, the scan is deleted from this phone, so look through it before you upload. Photos you picked from your library stay there.',
  'The in-app camera can save your location when you allow access and enable it in Privacy. Photos you pick may already contain location data.',
  'The finished model, with its routes drawn on, is shown to everyone in the app.',
  'Uploads wait for Wi-Fi unless you allow cellular in Settings.',
];

/** /scan/consent?scan=<id>: shown once, before a phone's first upload (#45). */
export default function UploadConsentScreen() {
  const { scan } = useLocalSearchParams<{ scan: string }>();

  if (Platform.OS === 'web') {
    return (
      <Page title="Before you upload" onBack={() => backOr('/')}>
        <AppText type="heading">Use the phone app to upload photos</AppText>
        <AppText>You can review photos here until you reload or close this page.</AppText>
      </Page>
    );
  }

  function agree() {
    giveUploadConsent();
    startUpload(scan);
    router.back();
  }

  return (
    <Page title="Before you upload" onBack={() => backOr('/')}>
      <AppText type="heading">What happens to your photos</AppText>
      {POINTS.map((point) => (
        <View key={point} style={styles.point}>
          <AppText>•</AppText>
          <AppText style={styles.flex}>{point}</AppText>
        </View>
      ))}
      <View style={styles.actions}>
        <ActionButton icon="cloud-upload-outline" label="Agree and upload" onPress={agree} primary />
        <ActionButton label="Not now" onPress={() => router.back()} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  point: { flexDirection: 'row', gap: Spacing.two },
  flex: { flex: 1 },
  actions: { gap: Spacing.two, marginTop: Spacing.two },
});
