import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { useProfile } from '@/data/auth';
import { Loading, Message } from '@/ui/components';
import { backOr } from '@/ui/nav';
import { PageFrame } from '@/ui/page';

/**
 * The moderator section, for the moderator account on a laptop browser: its
 * screens are made for a mouse and a wide screen, and use the browser's
 * dialogs. Only the screens are kept from everyone else here; row-level
 * security is what stops other accounts from seeing or changing anything.
 */
// A review page opened from a link still has the queue to go back to.
export const unstable_settings = { anchor: 'index' };

const LAPTOP = 'Moderator tools are in the web app. Open it in a browser on a laptop.';

export default function ModerateLayout() {
  const { profile, loading, error } = useProfile();

  let gate = null;
  if (Platform.OS !== 'web') gate = <Message title="Use a laptop" detail={LAPTOP} />;
  else if (loading) gate = <Loading />;
  else if (error) gate = <Message title="Couldn't check your account" detail={error.message} />;
  else if (!profile) gate = <Message title="Sign in first" detail="Moderator tools need the moderator account." />;
  else if (!profile.is_moderator) gate = <Message title="Moderators only" detail="This account can't use moderator tools." />;

  if (gate) {
    return (
      <PageFrame title="Moderator tools" onBack={() => backOr('/(tabs)/profile')}>
        {gate}
      </PageFrame>
    );
  }
  // Each screen draws its own top, as the rest of the app does.
  return <Stack screenOptions={{ headerShown: false }} />;
}
