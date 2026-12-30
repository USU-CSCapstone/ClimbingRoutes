import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Spacing, TapTarget } from '@/constants/theme';
import type { SearchResult } from '@/core/types';
import { lengthText } from '@/core/units';
import type { SavedPlace } from '@/data/guide-prefs';
import { useSavedRoutes, useSetSaved } from '@/data/logbook';
import { usePreferences } from '@/data/preferences';
import { useArea, useClimb, useResolveWall } from '@/data/queries';
import { useGuideLayout } from '@/hooks/use-guide-layout';
import { useTheme } from '@/hooks/use-theme';
import { climbCount, count, disciplineText } from '@/ui/components';
import { SectionLink } from '@/ui/guide/controls';
import { CANYON, Cover, hasRelief, WallArt } from '@/ui/guide/media';
import { GuidePlace, ModelLabel } from '@/ui/guide/place';
import { PlaceBookmark } from '@/ui/guide/places';
import { tap } from '@/ui/haptics';
import { FEATURED_ROUTES, FEATURED_WALL } from '@/ui/home/featured-wall';
import { WallStage } from '@/ui/home/wall-stage';
import { CLIP } from '@/ui/kit';
import { MotionPressable } from '@/ui/motion';
import { useHrefs } from '@/ui/nav';
import { AppText } from '@/ui/text';

export type RouteResult = Extract<SearchResult, { kind: 'climb' }> & { wallUuid?: string };
export type Result = SavedPlace | RouteResult;

export function SearchRow({ item, detail, active, preview }: {
  item: Result; detail?: string; active?: boolean; preview?: () => void;
}) {
  const theme = useTheme();
  const hrefs = useHrefs();
  if (item.kind === 'area') {
    return (
      <View style={styles.area}>
        <View style={styles.flex}>
          <GuidePlace place={item} detail={detail ?? item.path.slice(-3).join(' › ')} search selected={active} onPreview={preview} />
        </View>
        <PlaceBookmark place={item} />
      </View>
    );
  }
  const mapped = item.wallUuid === FEATURED_WALL.uuid && FEATURED_ROUTES.some((r) => r.name === item.name);
  const caption = [disciplineText(item.disciplines), item.path.slice(-2).join(' › ')].filter(Boolean).join(' · ');
  return (
    <View style={[styles.route, { borderColor: theme.border }, active && { backgroundColor: theme.sage }]}>
      <MotionPressable kind="row" role="link" onPress={() => router.push(hrefs.climb(item.uuid))}
        onHoverIn={preview} onFocus={preview} style={styles.open}>
        <AppText color="pine" style={styles.grade}>{item.grade?.text ?? '–'}</AppText>
        <View style={styles.flex}>
          <AppText style={styles.label} numberOfLines={2}>{item.name}</AppText>
          {caption ? <AppText numberOfLines={2} color="textSecondary" style={styles.caption}>{caption}</AppText> : null}
        </View>
        {mapped ? <ModelLabel search /> : null}
      </MotionPressable>
      <Save route={item} />
    </View>
  );
}

function Save({ route }: { route: RouteResult }) {
  const theme = useTheme();
  const saved = useSavedRoutes().data?.find((entry) => entry.climb_uuid === route.uuid);
  const save = useSetSaved();
  const resolveWall = useResolveWall();
  const [resolving, setResolving] = useState(false);
  const [failed, setFailed] = useState(false);
  async function toggle() {
    tap();
    setFailed(false);
    // National search returns names only. Resolve the actual wall ID on demand.
    const known = saved?.wall_uuid ?? route.wallUuid;
    setResolving(true);
    const parent = known ? null : await resolveWall(route.uuid).catch(() => null);
    setResolving(false);
    const wallUuid = known ?? parent?.uuid;
    if (!wallUuid) return setFailed(true);
    save.mutate({ saved: !saved, route: {
      climbUuid: route.uuid, wallUuid, wallName: saved?.wall_name ?? parent?.name ?? route.path.at(-1) ?? '',
      name: route.name, grade: route.grade?.text ?? null,
    } });
  }
  const busy = save.isPending || resolving;
  return (
    <MotionPressable role="button" kind="icon" aria-pressed={!!saved} disabled={busy} onPress={toggle}
      accessibilityLabel={(saved ? 'Unsave ' : 'Save ') + route.name} style={styles.save}>
      {busy ? <ActivityIndicator color={theme.pine} /> : failed || save.error ?
        <AppText type="small" color="danger" accessibilityLiveRegion="polite">Retry</AppText> :
        <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={21} color={theme.pine} />}
    </MotionPressable>
  );
}

export function SearchPreview({ item, detail }: { item: Result; detail?: string }) {
  const hrefs = useHrefs();
  const theme = useTheme();
  const { height } = useGuideLayout();
  const { units } = usePreferences();
  const climb = useClimb(item.uuid, item.kind === 'climb' && !item.wallUuid).data;
  const wallUuid = item.kind === 'area' ? item.uuid : item.wallUuid ?? climb?.path.at(-1)?.uuid;
  const [chosen, setChosen] = useState(-1);
  const [previous, setPrevious] = useState(item.uuid);
  if (previous !== item.uuid) {
    setPrevious(item.uuid);
    setChosen(-1);
  }
  const picked = item.kind === 'climb' ? FEATURED_ROUTES.findIndex((r) => r.name === item.name) : chosen;
  const wall = useArea(FEATURED_WALL.uuid).data;
  const route = wall?.climbs.find((c) => c.name === FEATURED_ROUTES[picked]?.name);
  const area = item.kind === 'area' && !item.isLeaf;
  const action = item.kind === 'climb' ? 'Open route' : area ? 'Explore area' : 'Open wall';
  const link = item.kind === 'climb' ? hrefs.climb(item.uuid) : wallUuid === FEATURED_WALL.uuid ?
    hrefs.wall(FEATURED_WALL.uuid, route?.uuid) : hrefs.area(item.uuid, item.isLeaf);
  const caption = item.kind === 'climb'
    ? [item.grade?.text, disciplineText(item.disciplines), climb?.lengthMeters && lengthText(climb.lengthMeters, units),
      climb?.bolts && count(climb.bolts, 'bolt')]
    : [item.totalClimbs ? climbCount(item.totalClimbs) : null, detail];
  const photo = wallUuid === FEATURED_WALL.uuid || wallUuid === CANYON.uuid;
  const location = item.kind === 'area' ? item.location : climb?.location;
  return (
    <View style={[styles.preview, { backgroundColor: theme.raised, borderColor: theme.border }]}>
      {photo || hasRelief(location) ? (
        <View style={{ height: Math.max(110, Math.min(height - 400, photo ? 375 : 190, height * 0.4)) }}>
          {wallUuid === FEATURED_WALL.uuid ?
            <WallStage picked={picked} onPick={(index) => {
              tap();
              if (item.kind === 'climb') router.push(hrefs.wall(FEATURED_WALL.uuid, wall?.climbs.find((c) => c.name === FEATURED_ROUTES[index].name)?.uuid));
              else setChosen(index === picked ? -1 : index);
            }} /> : wallUuid === CANYON.uuid ? <Cover kind="area" /> : <WallArt uuid={wallUuid ?? item.uuid} location={location} />}
        </View>
      ) : null}
      <View style={styles.info}>
        <View style={styles.location}>
          <Ionicons name="location-outline" size={17} color={theme.pine} />
          <AppText color="pine" type="small" numberOfLines={1} style={styles.flex}>{item.path.slice(-2).reverse().join(', ') || 'USA'}</AppText>
        </View>
        <AppText type="title" numberOfLines={2} style={styles.title}>{item.name}</AppText>
        <AppText type="small" color="textSecondary">{caption.filter(Boolean).join(' · ')}</AppText>
        {!photo && height >= 650 && (item.kind === 'area'
          ? <AreaSummary uuid={item.uuid} />
          : climb?.description ? <AppText type="small" numberOfLines={4} style={styles.summary}>{climb.description}</AppText> : null)}
        <View style={styles.location}><SectionLink search label={action} onPress={() => router.push(link)} /></View>
      </View>
    </View>
  );
}

function AreaSummary({ uuid }: { uuid: string }) {
  const { data } = useArea(uuid);
  if (!data) return null;
  const names = data.isLeaf ? data.climbs.map((c) => [c.name, c.grade?.text].filter(Boolean).join(' · ')) : data.children.map((a) => a.name);
  if (!data.description && !names.length) return null;
  return (
    <AppText type="small" numberOfLines={4} style={styles.summary}>
      {data.description || names.slice(0, 4).join('\n')}
    </AppText>
  );
}

const styles = StyleSheet.create({
  area: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  route: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: TapTarget + 8, paddingVertical: Spacing.two, gap: Spacing.two },
  grade: { fontSize: 15, fontWeight: '700', width: 56 },
  label: { fontSize: 16, fontWeight: '700', letterSpacing: -0.3 },
  caption: { fontSize: 13, lineHeight: 19 },
  save: { minWidth: 40, minHeight: TapTarget, justifyContent: 'center', alignItems: 'center' },
  preview: { flex: 0.69, alignSelf: 'flex-start', borderWidth: 1, borderRadius: 18, overflow: CLIP },
  info: { paddingHorizontal: Spacing.four, paddingTop: Spacing.three, paddingBottom: Spacing.one, gap: Spacing.one },
  location: { flexDirection: 'row', gap: Spacing.one, alignItems: 'center' },
  summary: { marginTop: Spacing.three, lineHeight: 22 },
  title: { fontSize: 26, lineHeight: 33, marginTop: Spacing.two },
});
