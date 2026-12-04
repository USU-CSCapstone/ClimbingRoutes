import { PasswordForm } from '@/ui/settings/account-forms';
import { SettingsScreen } from '@/ui/settings/screen';

/** /settings/password: a new password for the account. */
export default function PasswordScreen() {
  return (
    <SettingsScreen title="Password">
      <PasswordForm />
    </SettingsScreen>
  );
}
