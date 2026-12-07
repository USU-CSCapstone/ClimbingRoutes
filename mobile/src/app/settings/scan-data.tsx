import { DocBody, SCAN_DATA } from '@/ui/settings/legal';
import { SettingsScreen } from '@/ui/settings/screen';

/** /settings/scan-data: what goes to the team with a scan. */
export default function ScanDataScreen() {
  return (
    <SettingsScreen title="What a scan shares">
      <DocBody doc={SCAN_DATA} />
    </SettingsScreen>
  );
}
