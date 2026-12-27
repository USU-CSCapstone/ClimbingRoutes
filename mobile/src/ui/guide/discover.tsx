import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Guide, Spacing, TapTarget } from '@/constants/theme';
import { useFilters } from '@/data/filters';
import { useUserLocation } from '@/data/location';
import { shownArea, useArea, useChildStats } from '@/data/queries';
import { useGuideLayout } from '@/hooks/use-guide-layout';
import { climbCount, count, SkeletonRows } from '@/ui/components';
import { PhotoButton, SectionLink } from '@/ui/guide/controls';
import { CANYON, Cover, PhotoError, usePhoto } from '@/ui/guide/media';
import { gradeRange, GuidePlace } from '@/ui/guide/place';
import { FEATURED_WALL } from '@/ui/home/featured-wall';
import { CLIP, Headline } from '@/ui/kit';
import { MotionPressable } from '@/ui/motion';
import { useHrefs } from '@/ui/nav';
import { AppText } from '@/ui/text';

export function useCanyonWalls() {
  const area = useArea(CANYON.uuid);
  const filters = useFilters();
  const stats = useChildStats(CANYON.uuid, true);
  const { location } = useUserLocation();
  const walls = (area.data?.children ?? [])
    .filter((c) => c.isLeaf && shownArea(c, stats?.[c.uuid] ?? null, filters, location))
    .sort((a, b) => Number(b.uuid === FEATURED_WALL.uuid) - Number(a.uuid === FEATURED_WALL.uuid));
  return { area, walls, stats };
}

export function CanyonCard() {
  const hrefs = useHrefs();
  const photo = usePhoto('area');
  const { wide, width } = useGuideLayout();
  const canyon = useArea(CANYON.uuid).data;
  const n = canyon?.children.filter((c) => c.isLeaf).length ?? 0;
  const detail = canyon ? [n ? count(n, 'wall') : null, climbCount(canyon.totalClimbs)].filter(Boolean).join(' · ') : 'Explore walls';
  return (
    <View>
      <MotionPressable kind="card" role="link" accessibilityLabel={CANYON.name + ', Utah. ' + detail}
        onPress={() => router.push(hrefs.area(CANYON.uuid))}
        style={[styles.canyon, { minHeight: wide ? Math.min(280, width * 0.165) : Math.min(210, Math.max(146, width * 0.37)),
          padding: wide ? Spacing.four : Spacing.three }]}>
        <Cover kind="area" />
        <View style={styles.location}>
          <Ionicons name="location-outline" color={Guide.white} size={16} />
          <AppText style={styles.detail}>Utah</AppText>
        </View>
        <Headline style={[styles.name, wide && { fontSize: 38, lineHeight: 48 }]}>{CANYON.name}</Headline>
        <AppText style={styles.detail}>{detail}</AppText>
      </MotionPressable>
      <View style={styles.camera}>
        <PhotoButton label={photo.custom ? 'Restore original canyon photo' : 'Try a canyon photo on Home, Explore and Search'}
          icon={photo.custom ? 'refresh' : 'camera-outline'} onPress={photo.custom ? photo.reset : photo.choose} />
      </View>
      <MotionPressable role="link" accessibilityLabel="Map of Logan Canyon" onPress={() => router.navigate('/(tabs)/(map)/map?focus=logan')}
        style={[styles.map, wide && { right: Spacing.four, bottom: Spacing.three }]}>
        <View style={styles.mapPill}>
          <Ionicons name="map-outline" color={Guide.ink} size={17} />
          <AppText style={styles.mapText}>Map</AppText>
        </View>
      </MotionPressable>
      {photo.error ? <PhotoError /> : null}
    </View>
  );
}

export function CanyonList() {
  const { area, walls, stats } = useCanyonWalls();
  const { wide } = useGuideLayout();
  const hrefs = useHrefs();
  return (
    <View>
      <View style={styles.line}>
        <Headline style={styles.heading}>Walls in Logan Canyon</Headline>
        <SectionLink label={walls.length ? 'All ' + walls.length : 'All walls'} onPress={() => router.push(hrefs.area(CANYON.uuid))} />
      </View>
      {area.isPending ? <SkeletonRows count={2} /> : null}
      {walls.slice(0, 4).map((wall) => <GuidePlace key={wall.uuid} large={wide} place={wall} detail={gradeRange(stats?.[wall.uuid])} />)}
      {!area.isPending && !walls.length ? (
        <AppText color="textSecondary">{area.error ? 'Couldn’t load the featured walls.' : 'No walls match your filters.'}</AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  canyon: { overflow: CLIP, borderRadius: 17, justifyContent: 'flex-end' },
  camera: { position: 'absolute', right: Spacing.one, top: Spacing.one },
  location: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  name: { fontSize: 27, lineHeight: 35, letterSpacing: -1, color: Guide.white, marginVertical: 2 },
  detail: { fontSize: 14, fontWeight: '700', color: Guide.white, lineHeight: 20 },
  map: { position: 'absolute', right: 12, bottom: 4, minHeight: TapTarget, justifyContent: 'center' },
  mapPill: { backgroundColor: Guide.white, borderRadius: 26, paddingHorizontal: 14, minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 7 },
  mapText: { color: Guide.ink, fontWeight: '700', fontSize: 14 },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { fontSize: 22, lineHeight: 28, letterSpacing: -0.75, flexShrink: 1 },
});
