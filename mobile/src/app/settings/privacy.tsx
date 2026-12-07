import { PrivacyRows } from '@/ui/settings/privacy';
import { openSettings } from '@/ui/settings/sections';
import { SettingsScreen } from '@/ui/settings/screen';

/** /settings/privacy: who sees what, what leaves the phone, and your data. */
export default function PrivacyScreen() {
  return (
    <SettingsScreen title="Privacy settings">
      <PrivacyRows onScanData={() => openSettings('scan-data')} />
    </SettingsScreen>
  );
}
