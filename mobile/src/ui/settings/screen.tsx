import { type Href, Redirect } from 'expo-router';
import type { ReactNode } from 'react';

import { Spacing } from '@/constants/theme';
import { useSession } from '@/data/auth';
import { Loading } from '@/ui/components';
import { Page } from '@/ui/page';

/** One column a thumb can reach down, kept readable on a wide screen. */
export const SETTINGS_WIDTH = 640;

/**
 * The frame every Settings page shares: the round Back, the page's big title
 * and one scrolling column, as on the rest of the app's pages. Settings is for
 * a signed-in account, so signed out it goes to the Profile tab, which has the
 * ways in. `up` is where Back goes when the page was opened from a link.
 */
export function SettingsScreen({ title, up = '/settings' as Href, children }: { title: string; up?: Href; children: ReactNode }) {
  const { session, loading } = useSession();
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/(tabs)/profile" />;
  return (
    <Page title={title} up={up} width={SETTINGS_WIDTH} gap={Spacing.four}>
      {children}
    </Page>
  );
}
