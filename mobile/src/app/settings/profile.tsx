import { EditProfile } from '@/ui/settings/edit-profile';
import { SettingsScreen } from '@/ui/settings/screen';

/** /settings/profile: your picture and username. */
export default function EditProfileScreen() {
  return (
    <SettingsScreen title="Edit profile">
      <EditProfile />
    </SettingsScreen>
  );
}
