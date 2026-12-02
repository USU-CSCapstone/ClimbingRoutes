import { type Href, Redirect, router, Stack, useLocalSearchParams } from 'expo-router';

import { useLatestModel } from '@/data/models';
import { useArea } from '@/data/queries';
import { Loading, Message } from '@/ui/components';
import { WallView } from '@/ui/wall/wall-view';

/**
 * /walls/<OpenBeta area uuid>?route=<uuid> opens the wall's newest published model,
 * with that route selected. A wall with no model gets the same page, prompting a scan.
 */
export default function WallScreen() {
  const { id, route } = useLocalSearchParams<{ id: string; route?: string }>();
  const model = useLatestModel(id);
  const area = useArea(id);

  if (model.data === undefined || area.data === undefined) {
    const error = model.error ?? area.error;
    if (!error) return <Loading />;
    return (
      <>
        <Stack.Screen options={{ headerShown: true, title: 'Wall' }} />
        <Message title="Couldn't open this wall" detail={error.message} />
      </>
    );
  }
  if (!area.data) {
    return (
      <>
        <Stack.Screen options={{ headerShown: true, title: 'Wall not found' }} />
        <Message title="Wall not found" />
      </>
    );
  }
  // Not a wall, so nothing to show here: list what's in the area instead.
  if (!model.data && !area.data.isLeaf) return <Redirect href={`/(tabs)/(explore)/area/${id}` as Href} />;
  return (
    <WallView
      wall={{ uuid: area.data.uuid, name: area.data.name }}
      model={model.data}
      selected={route || null}
      onSelect={(uuid) => router.setParams({ route: uuid ?? undefined })}
    />
  );
}
