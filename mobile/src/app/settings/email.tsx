import { EmailForm } from '@/ui/settings/account-forms';
import { SettingsScreen } from '@/ui/settings/screen';

/** /settings/email: the email the account signs in with. */
export default function EmailScreen() {
  return (
    <SettingsScreen title="Email">
      <EmailForm />
    </SettingsScreen>
  );
}
