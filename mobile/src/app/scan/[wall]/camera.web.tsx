import { useLocalSearchParams } from 'expo-router';

import { Message } from '@/ui/components';
import { PageFrame } from '@/ui/page';
import { scanHref } from '@/ui/scan/controls';

/**
 * The guided camera's stand-in on the web, where photos are picked from the
 * computer instead (#52). The camera (#51) and its scan storage are phone only.
 */
export default function CameraScreen() {
  const { wall } = useLocalSearchParams<{ wall: string }>();
  return (
    <PageFrame title="Camera" up={scanHref(wall)}>
      <Message
        title="The camera is in the phone app"
        detail="On the web, you'll pick the photos from your computer instead. That's coming soon."
      />
    </PageFrame>
  );
}
