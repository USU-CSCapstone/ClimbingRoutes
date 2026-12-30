import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Guide, Spacing, TapTarget } from '@/constants/theme';
import type { SavedRoute } from '@/core/database';
import { dayLabel } from '@/core/days';
import { wallRoutes } from '@/core/walls';
import { useClimbedRoutes, useSavedRoutes, useSetSaved } from '@/data/logbook';
import { useLatestModel, useRouteLines } from '@/data/models';
import { useArea } from '@/data/queries';
import { useGuideLayout } from '@/hooks/use-guide-layout';
import { useTheme } from '@/hooks/use-theme';
import { disciplineText } from '@/ui/components';
import { WallArt } from '@/ui/guide/media';
import { ModelLabel } from '@/ui/guide/place';
import { tap } from '@/ui/haptics';
import { CLIP, Headline } from '@/ui/home/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { useHrefs } from '@/ui/nav';
import { routeOnWall } from '@/ui/profile/climbed';
import { Busy, Empty, EmptyAction } from '@/ui/profile/kit';
import { ActionButton } from '@/ui/scan/controls';
import { AppText } from '@/ui/text';
import { placeName } from '@/ui/wall/parts';
/** The routes this account saved, under the wall each is on, with the wall saved to most recently first. */
export function SavedTab() {
  const saved = useSavedRoutes();
  const climbed = useClimbedRoutes();

  if (saved.error) {
    return (
      <Empty icon="cloud-offline-outline" title="Couldn't load your saved routes" detail={saved.error.message}>
        <ActionButton icon="refresh" label="Try again" onPress={() => saved.refetch()} />
      </Empty>
    );
  }
  if (!saved.data) return <Busy />;
  if (!saved.data.length) {
    return (
      <Empty icon="bookmark-outline" title="No saved routes yet" detail="Tap the bookmark on a route to keep it here.">
        <EmptyAction icon="compass-outline" label="Find a wall" onPress={() => router.navigate('/(tabs)/(explore)/explore')} />
      </Empty>
    );
  }

  const walls = new Map<string, SavedRoute[]>();
  for (const route of saved.data) walls.set(route.wall_uuid, [...(walls.get(route.wall_uuid) ?? []), route]);
  const climbedOn = new Map((climbed.data ?? []).map((c) => [c.climb_uuid, c.climbed_on]));

  return (
    <View>
      {[...walls].map(([wallUuid, routes]) => (
        <WallGroup key={wallUuid} wallUuid={wallUuid} saved={routes} climbedOn={climbedOn} />
      ))}
    </View>
  );
}

/**
 * One wall and the routes saved on it. The names and grades come with the
 * saves, so the list shows at once; each route's number on the wall and
 * whether it's drawn in 3D fill in once the wall has loaded.
 */
function WallGroup({ wallUuid, saved, climbedOn }: { wallUuid: string; saved: SavedRoute[]; climbedOn: Map<string, string> }) {
  const theme = useTheme();
  const area = useArea(wallUuid);
  const model = useLatestModel(wallUuid);
  const lines = useRouteLines(model.data?.id);
  const setSaved = useSetSaved();

  const hasModel = model.data != null;
  const linesKnown = lines.data !== undefined;
  const hrefs = useHrefs();
  const { wide } = useGuideLayout();
  const onWall = new Map(area.data ? wallRoutes(area.data.climbs, lines.data ?? []).map((r) => [r.uuid, r]) : []);
  const name = area.data?.name ?? saved[0].wall_name;
  const place = placeName(area.data);

  return (
    <View>
      <MotionPressable role="link" kind="row" style={styles.wall} onPress={() => router.push(hrefs.wall(wallUuid))}>
        <View style={styles.flex}>
          <View style={styles.title}>
            <Headline numberOfLines={1} style={styles.wallName}>{name}</Headline>
            {hasModel ? <ModelLabel /> : null}
          </View>
          {place ? <AppText style={styles.detail} color="textSecondary" numberOfLines={1}>{place}</AppText> : null}
        </View>
        <HoverShift x={3}><Ionicons name="chevron-forward" size={18} color={theme.text} /></HoverShift>
      </MotionPressable>
      <View>
        {saved.map((route) => {
          const found = onWall.get(route.climb_uuid);
          const drawn = hasModel && linesKnown && found ? (found.line ? 'In 3D' : 'Not drawn yet') : null;
          const day = climbedOn.get(route.climb_uuid);
          const kind = found ? disciplineText(found.disciplines) : '';
          // With a climb to mention there's no room for the type as well.
          const details = (day ? [drawn, `Climbed ${dayLabel(day)}`] : [kind, drawn]).filter(Boolean).join(' · ');
          return (
            <View key={route.climb_uuid} style={[styles.row, { borderBottomColor: theme.border }]}>
              <MotionPressable
                role="link"
                accessibilityLabel={[route.name, route.grade ?? 'no grade', details].filter(Boolean).join(', ')}
                onPress={() => router.push(routeOnWall(wallUuid, route.climb_uuid))}
                kind="row"
                style={({ hovered, pressed }) => [styles.open, (hovered || pressed) && { backgroundColor: theme.backgroundElement }]}>
                <View style={[styles.thumb, wide && { width: 94, height: 78 }]}>
                  <WallArt uuid={wallUuid} route={route.name} location={area.data?.location} />
                  {found ? (
                    <View style={styles.number}>
                      <AppText style={styles.digit}>{found.number}</AppText>
                    </View>
                  ) : null}
                </View>
                <View style={styles.flex}>
                  <AppText serif={wide} numberOfLines={2} style={[styles.name, wide && { fontSize: 22, lineHeight: 30 }]}>{route.name}</AppText>
                  <AppText color="textSecondary" numberOfLines={2} style={styles.detail}>
                    {day ? 'Climbed ' + dayLabel(day) : [kind, drawn === 'Not drawn yet' ? drawn : null].filter(Boolean).join(' · ')}
                  </AppText>
                </View>
                <AppText style={styles.grade}>{route.grade ?? '–'}</AppText>
                {day ? <Ionicons name="checkmark" size={16} color={theme.pine} /> : null}
              </MotionPressable>
              <MotionPressable
                kind="icon"
                role="button"
                accessibilityLabel={`Take ${route.name} off your saved routes`}
                disabled={setSaved.isPending}
                onPress={() => {
                  tap();
                  setSaved.mutate({
                    route: { climbUuid: route.climb_uuid, wallUuid, name: route.name, grade: route.grade, wallName: route.wall_name },
                    saved: false,
                  });
                }}
                style={styles.bookmark}>
                <Ionicons name="bookmark" size={22} color={theme.accent} />
              </MotionPressable>
            </View>
          );
        })}
      </View>
      {setSaved.error ? <AppText color="danger" type="small">{setSaved.error.message}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  wall: { flexDirection: 'row', alignItems: 'center', minHeight: 70, paddingVertical: 11 },
  title: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  thumb: { width: 58, height: 50, borderRadius: 8, overflow: CLIP },
  number: { position: 'absolute', bottom: 3, left: 3, borderRadius: 12, backgroundColor: Guide.glass,
    width: 19, height: 19, alignItems: 'center', justifyContent: 'center' },
  digit: { color: Guide.white, fontWeight: '700', fontSize: 11, lineHeight: 15 },
  wallName: { fontSize: 22, lineHeight: 27, letterSpacing: -0.6, flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 },
  open: { flex: 1, minHeight: TapTarget, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  bookmark: { width: 42, minHeight: TapTarget, justifyContent: 'center', alignItems: 'flex-end' },
  name: { fontWeight: '700', fontSize: 16, lineHeight: 23, letterSpacing: -0.4 },
  grade: { fontWeight: '700', fontSize: 15, lineHeight: 20 },
  detail: { fontSize: 13, lineHeight: 18 },
});
