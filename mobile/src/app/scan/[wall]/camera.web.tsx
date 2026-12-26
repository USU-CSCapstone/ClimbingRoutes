import { router, useLocalSearchParams } from 'expo-router';

import { Button, Message } from '@/ui/components';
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
        detail="You can review photos on this device. Use the phone app to take or upload photos."
        action={<Button label="Choose photos" onPress={() => router.replace(scanHref(wall, 'upload'))} />}
      />
    </PageFrame>
  );
}
