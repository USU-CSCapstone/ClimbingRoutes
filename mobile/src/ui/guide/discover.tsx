import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Guide, Spacing, TapTarget } from '@/constants/theme';
import { useFilters } from '@/data/filters';
import { type SavedPlace, useCoverPhoto, useLibrary } from '@/data/guide-prefs';
import { useUserLocation } from '@/data/location';
import { shownArea, useArea, useChildStats } from '@/data/queries';
import { useGuideLayout } from '@/hooks/use-guide-layout';
import { useTheme } from '@/hooks/use-theme';
import { climbCount, count, SkeletonRows } from '@/ui/components';
import { PhotoButton, SectionLink } from '@/ui/guide/controls';
import { Cover, PhotoError } from '@/ui/guide/media';
import { gradeRange, GuidePlace } from '@/ui/guide/place';
import { FEATURED_WALL } from '@/ui/home/featured-wall';
import { CLIP, Headline } from '@/ui/kit';
import { MotionPressable } from '@/ui/motion';
import { openMap, useHrefs } from '@/ui/nav';
import { AppText } from '@/ui/text';

const pickFavorite = () => router.push('/settings/favorite' as Href);

export function FavoriteCard() {
  const theme = useTheme();
  const { favorite } = useLibrary();
  if (favorite) return <AreaBanner key={favorite.uuid} favorite={favorite} />;
  return (
    <MotionPressable kind="row" role="link" accessibilityLabel="Choose a favorite climbing area"
      onPress={pickFavorite} style={[styles.prompt, { backgroundColor: theme.sage }]}>
      <Ionicons name="heart-outline" size={23} color={theme.pine} />
      <View style={{ flex: 1, gap: Spacing.one }}>
        <AppText type="heading" color="pine">Choose a favorite area</AppText>
        <AppText type="small">Keep the walls you visit most within reach.</AppText>
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.pine} />
    </MotionPressable>
  );
}

function AreaBanner({ favorite }: { favorite: SavedPlace }) {
  const hrefs = useHrefs();
  const photo = useCoverPhoto(favorite.uuid);
  const { wide, width } = useGuideLayout();
  const area = useArea(favorite.uuid).data;
  const state = area?.path[1]?.name ?? favorite.path[1] ?? 'USA';
  const walls = area?.children.filter((c) => c.isLeaf).length;
  const detail = [walls != null ? count(walls, 'wall') : null, climbCount(area?.totalClimbs ?? favorite.totalClimbs)].filter(Boolean).join(' · ');
  return (
    <View>
      <View style={[styles.banner, { minHeight: wide ? Math.min(280, width * 0.17) : 182 }]}>
        {photo.uri ? <Cover kind="area" photo={photo.uri} /> : null}
        {/* Only the title lifts. The two controls stay above its hit area on hover. */}
        <MotionPressable role="link" kind="link" accessibilityLabel={[favorite.name, state, detail].join(', ')}
          onPress={() => router.push(hrefs.area(favorite.uuid))} style={styles.area}>
          <View style={styles.location}>
            <Ionicons name="location-outline" color={Guide.white} size={16} />
            <AppText style={styles.detail}>{state}</AppText>
          </View>
          <Headline style={[styles.name, wide && { fontSize: 36, lineHeight: 44 }]}>{favorite.name}</Headline>
          <AppText style={styles.detail}>{detail}</AppText>
        </MotionPressable>
        <View style={styles.camera}>
          {photo.uri ? <PhotoButton icon="camera-outline" label="Change area photo" onPress={photo.choose} /> :
            <MotionPressable kind="link" role="button" onPress={photo.choose} style={styles.upload}>
              <Ionicons name="camera-outline" size={18} color={Guide.lime} />
              <AppText style={[styles.detail, { color: Guide.lime }]}>Add a photo</AppText>
            </MotionPressable>}
        </View>
        <MotionPressable role="link" accessibilityLabel={'Map of ' + favorite.name} onPress={() => openMap(favorite.uuid)}
          style={styles.map}>
          <View style={styles.mapPill}>
            <Ionicons name="map-outline" color={Guide.ink} size={17} />
            <AppText style={styles.mapText}>Map</AppText>
          </View>
        </MotionPressable>
      </View>
      {photo.error ? <PhotoError /> : null}
      <View style={styles.actions}>
        <SectionLink label="Change favorite" onPress={pickFavorite} />
        {photo.uri ? <SectionLink label="Remove photo" onPress={photo.reset} /> : null}
      </View>
    </View>
  );
}

export function FavoriteList() {
  const { favorite } = useLibrary();
  return favorite ? <AreaList favorite={favorite} /> : null;
}

function AreaList({ favorite }: { favorite: SavedPlace }) {
  const { wide } = useGuideLayout();
  const hrefs = useHrefs();
  const area = useArea(favorite.uuid);
  const filters = useFilters();
  const stats = useChildStats(favorite.uuid, true);
  const { location } = useUserLocation();
  const places = (area.data?.children ?? [])
    .filter((c) => shownArea(c, stats?.[c.uuid] ?? null, filters, location))
    .sort((a, b) => Number(b.uuid === FEATURED_WALL.uuid) - Number(a.uuid === FEATURED_WALL.uuid) || Number(b.isLeaf) - Number(a.isLeaf));
  const walls = places.filter((p) => p.isLeaf);
  const shown = walls.length ? walls : places;
  return (
    <View>
      <View style={styles.actions}>
        <Headline style={styles.heading}>{walls.length ? 'Walls' : 'Areas'} in {favorite.name}</Headline>
        <SectionLink label={shown.length ? 'All ' + shown.length : 'View area'} onPress={() => router.push(hrefs.area(favorite.uuid))} />
      </View>
      {area.isPending ? <SkeletonRows count={2} /> : null}
      {shown.slice(0, 4).map((place) => <GuidePlace key={place.uuid} large={wide} place={place} detail={gradeRange(stats?.[place.uuid])} />)}
      {!area.isPending && !shown.length ? (
        <AppText color="textSecondary">{area.error ? 'Couldn’t load this area.' : 'No places match your filters.'}</AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  prompt: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three - 4, padding: Spacing.three, borderRadius: 14 },
  banner: { overflow: CLIP, borderRadius: 17, backgroundColor: Guide.forest },
  area: { flex: 1, padding: Spacing.three, paddingTop: TapTarget, paddingRight: 100, justifyContent: 'flex-end' },
  camera: { position: 'absolute', right: Spacing.one, top: 0, zIndex: 2 },
  upload: { flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: TapTarget, paddingHorizontal: Spacing.three },
  location: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  name: { fontSize: 27, lineHeight: 35, letterSpacing: -1, color: Guide.white, marginVertical: 2 },
  detail: { fontSize: 14, fontWeight: '700', color: Guide.white, lineHeight: 20 },
  map: { position: 'absolute', right: 12, bottom: 4, minHeight: TapTarget, justifyContent: 'center', zIndex: 2 },
  mapPill: { backgroundColor: Guide.white, borderRadius: 26, paddingHorizontal: 14, minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 7 },
  mapText: { color: Guide.ink, fontWeight: '700', fontSize: 14 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  heading: { fontSize: 22, lineHeight: 28, letterSpacing: -0.75, flexShrink: 1 },
});
