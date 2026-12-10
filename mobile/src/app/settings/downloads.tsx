import { Redirect } from 'expo-router';

import { useProfile } from '@/data/auth';
import { Downloads } from '@/ui/settings/downloads';
import { SettingsScreen } from '@/ui/settings/screen';

/** /settings/downloads: the 3D walls kept on this device. Settings doesn't offer it to the moderator, so a link there goes to Settings. */
export default function DownloadsScreen() {
  const { profile } = useProfile();
  if (profile?.is_moderator) return <Redirect href="/settings" />;
  return (
    <SettingsScreen title="Downloaded walls">
      <Downloads />
    </SettingsScreen>
  );
}
