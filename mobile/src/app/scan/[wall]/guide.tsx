import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { hasSeenGuide, markGuideSeen } from '@/data/scan-guide';
import { Page, PageFrame, PageHeading } from '@/ui/page';
import { scanHref } from '@/ui/scan/controls';
import { GuideCards, GuideReminder } from '@/ui/scan/guide';

/**
 * /scan/<wall>/guide: the capture guide (#50), for photos taken in the app. The
 * full set of cards the first time on this device, then a one-screen reminder
 * that can open the full set.
 */
export default function GuideScreen() {
  const { wall } = useLocalSearchParams<{ wall: string }>();
  const [full, setFull] = useState(() => !hasSeenGuide());

  function next() {
    markGuideSeen();
    router.push(scanHref(wall, 'prepare'));
  }

  if (!full) {
    return (
      <Page title="Quick reminder" up={scanHref(wall)}>
        <GuideReminder onContinue={next} onShowAll={() => setFull(true)} />
      </Page>
    );
  }
  return (
    <PageFrame up={scanHref(wall)}>
      <PageHeading>How to scan</PageHeading>
      <GuideCards onDone={next} />
    </PageFrame>
  );
}
