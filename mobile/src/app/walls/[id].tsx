import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useLatestModel } from '@/data/models';
import { useArea } from '@/data/queries';
import { useTheme } from '@/hooks/use-theme';
import { Loading, Message } from '@/ui/components';
import { areaHref, backOr, EXPLORE } from '@/ui/nav';
import { TopBar } from '@/ui/top-bar';
import { WallView } from '@/ui/wall/wall-view';

/**
 * /walls/<OpenBeta area uuid>?route=<uuid>: a wall's page, with that route
 * picked. Every wall opens here, from Explore, the map, Search, Home and
 * Profile, and it's the same page whether or not the wall has a 3D model.
 */
export default function WallScreen() {
  const { id, route } = useLocalSearchParams<{ id: string; route?: string }>();
  const theme = useTheme();
  const area = useArea(id);
  const model = useLatestModel(id);

  // The wall's routes come from OpenBeta and its model from Supabase. The page waits for both, but
  // only OpenBeta's is needed: if the model can't be looked up, the page says so in its place.
  // An error only stops the page when there's nothing to show. A refresh that fails, as with no
  // signal at the crag, leaves what was already loaded on screen.
  const areaFailed = area.data === undefined && area.error != null;
  const waiting = (area.data === undefined && !area.error) || (model.data === undefined && !model.error);
  if (waiting || !area.data) {
    return (
      <View style={[styles.page, { backgroundColor: theme.background }]}>
        <TopBar onBack={() => backOr(EXPLORE)} />
        {areaFailed ? (
          <Message icon="cloud-offline-outline" title="Couldn't load this wall" detail={area.error?.message} onRetry={() => area.refetch()} retrying={area.isFetching} />
        ) : waiting ? (
          <Loading />
        ) : (
          <Message icon="help-circle-outline" title="Wall not found" />
        )}
      </View>
    );
  }
  // Not a wall after all: list what's in the area instead.
  if (!area.data.isLeaf && !model.data) return <Redirect href={areaHref(id)} />;
  return (
    <WallView
      area={area.data}
      model={model.data ?? null}
      modelError={model.data === undefined ? model.error?.message : null}
      onRetryModel={() => model.refetch()}
      selected={route || null}
      onSelect={(uuid) => router.setParams({ route: uuid ?? undefined })}
    />
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
