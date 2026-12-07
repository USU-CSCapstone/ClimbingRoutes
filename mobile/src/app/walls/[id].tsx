import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';

import { useLatestModel } from '@/data/models';
import { useArea } from '@/data/queries';
import { Loading, Message } from '@/ui/components';
import { wallPageHref } from '@/ui/nav';
import { WallView } from '@/ui/wall/wall-view';

/**
 * /walls/<OpenBeta area uuid>?route=<uuid> opens the wall's newest published model
 * full screen, with that route selected. A wall with no model has only its page.
 */
export default function WallModelScreen() {
  const { id, route } = useLocalSearchParams<{ id: string; route?: string }>();
  const model = useLatestModel(id);
  const area = useArea(id);

  if (model.data === undefined || area.data === undefined) {
    const error = model.error ?? area.error;
    if (!error) return <Loading />;
    return (
      <>
        <Stack.Screen options={{ headerShown: true, title: 'Wall' }} />
        <Message icon="cloud-offline-outline" title="Couldn't open the 3D wall" detail={error.message} />
      </>
    );
  }
  if (!model.data || !area.data) return <Redirect href={wallPageHref(id)} />;
  return (
    <WallView
      wall={{ uuid: area.data.uuid, name: area.data.name }}
      model={model.data}
      selected={route || null}
      onSelect={(uuid) => router.setParams({ route: uuid ?? undefined })}
    />
  );
}
