import { Stack } from 'expo-router';

import { DocPage, PRIVACY_POLICY } from '@/ui/settings/legal';

/** /privacy-policy: what the app keeps and who sees it. Open to everyone, signed in or not. */
export default function PrivacyPolicyScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false, title: 'Privacy policy' }} />
      <DocPage doc={PRIVACY_POLICY} />
    </>
  );
}
