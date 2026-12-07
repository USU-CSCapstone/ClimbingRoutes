import { Downloads } from '@/ui/settings/downloads';
import { SettingsScreen } from '@/ui/settings/screen';

/** /settings/downloads: the 3D walls kept on this device. */
export default function DownloadsScreen() {
  return (
    <SettingsScreen title="Downloaded walls">
      <Downloads />
    </SettingsScreen>
  );
}
