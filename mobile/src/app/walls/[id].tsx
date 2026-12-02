import { type Href, Redirect, router, Stack, useLocalSearchParams } from 'expo-router';

import { useLatestModel } from '@/data/models';
import { useArea } from '@/data/queries';
import { Loading, Message } from '@/ui/components';
import { WallListView } from '@/ui/wall/wall-list-view';
import { WallView } from '@/ui/wall/wall-view';

/**
 * /walls/<OpenBeta area uuid>?route=<uuid> opens the wall's newest published model,
 * with that route selected. A wall with no model gets its route list, with an offer to scan it.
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
  const wall = { uuid: area.data.uuid, name: area.data.name };
  const onSelect = (uuid: string | null) => router.setParams({ route: uuid ?? undefined });
  if (!model.data) {
    return <WallListView wall={wall} isBoulder={area.data.isBoulder} selected={route || null} onSelect={onSelect} />;
  }
  return <WallView wall={wall} model={model.data} selected={route || null} onSelect={onSelect} />;
}
