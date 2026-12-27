import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Guide, Spacing, TapTarget } from '@/constants/theme';
import { matchesClimb } from '@/core/filters';
import { useFilters } from '@/data/filters';
import { useUserLocation } from '@/data/location';
import { shownArea, useArea, useChildStats } from '@/data/queries';
import { climbCount, count, disciplineText, GradePill, LinkRow, SkeletonRows } from '@/ui/components';
import { PhotoButton, SectionLink } from '@/ui/guide/controls';
import { CANYON, Cover, PhotoError, Thumbnail, usePhoto } from '@/ui/guide/media';
import { FEATURED_WALL } from '@/ui/home/featured-wall';
import { CLIP, GoCircle, Headline, SectionTitle } from '@/ui/kit';
import { MotionPressable } from '@/ui/motion';
import { useHrefs } from '@/ui/nav';
import { PlaceRow } from '@/ui/rows';
import { AppText } from '@/ui/text';

export const CATEGORIES = ['All', 'Areas', 'Walls', 'Routes'] as const;
export type Category = (typeof CATEGORIES)[number];

export function CanyonCard() {
  const hrefs = useHrefs();
  const photo = usePhoto('area');
  const { width } = useWindowDimensions();
  const canyon = useArea(CANYON.uuid).data;
  const n = canyon?.children.filter((c) => c.isLeaf).length ?? 0;
  const detail = canyon ? [n ? count(n, 'wall') : null, climbCount(canyon.totalClimbs)].filter(Boolean).join(' · ') : 'Explore walls';
  return (
    <View style={styles.wrap}>
      <MotionPressable kind="card" role="link" accessibilityLabel={`${CANYON.name}, Utah. ${detail}`}
        onPress={() => router.push(hrefs.area(CANYON.uuid))}
        style={[styles.canyon, { minHeight: Math.min(292, Math.max(195, width * 0.48)) }]}>
        <Cover kind="area" />
        <View style={styles.copy}>
          <AppText style={styles.state}><Ionicons name="location-outline" size={14} /> UTAH</AppText>
          <Headline style={[styles.name, { fontSize: Math.min(54, width * 0.094) }]}>{CANYON.name}</Headline>
          <AppText style={styles.detail}>{detail}</AppText>
        </View>
        <GoCircle size={44} background={Guide.lime} color={Guide.ink} />
      </MotionPressable>
      <View style={styles.camera}>
        <PhotoButton label={photo.custom ? 'Restore original canyon photo' : 'Try a canyon photo on Home and Search'}
          icon={photo.custom ? 'refresh' : 'camera-outline'} onPress={photo.custom ? photo.reset : photo.choose} />
      </View>
      {photo.error ? <PhotoError /> : null}
    </View>
  );
}

/** Give an empty search somewhere useful to start. All links still use the live guide. */
export function Discover({ category, onPick }: { category: Category; onPick: (value: Category) => void }) {
  const hrefs = useHrefs();
  const area = useArea(CANYON.uuid);
  const wall = useArea(FEATURED_WALL.uuid);
  const filters = useFilters();
  const stats = useChildStats(CANYON.uuid);
  const { location } = useUserLocation();
  const walls = (area.data?.children ?? []).filter((c) => c.isLeaf && shownArea(c, stats?.[c.uuid] ?? null, filters, location))
    .sort((a, b) => Number(b.uuid === FEATURED_WALL.uuid) - Number(a.uuid === FEATURED_WALL.uuid));
  const climbs = wall.data && shownArea(wall.data, null, filters, location)
    ? wall.data.climbs.filter((c) => matchesClimb(c, filters)) : [];
  const all = category === 'All';
  return (
    <View>
      {all || category === 'Areas' ? <CanyonCard /> : null}
      {all || category === 'Walls' ? (
        <>
          <View style={styles.line}>
            <SectionTitle>{all ? 'Walls' : CANYON.name}</SectionTitle>
            {all && walls.length > 2 ? <SectionLink label={`All ${walls.length}`} onPress={() => onPick('Walls')} /> : null}
          </View>
          {area.isPending ? <SkeletonRows count={2} /> : null}
          {walls.slice(0, all ? 2 : undefined).map((w) => (
            <PlaceRow key={w.uuid} {...w} href={hrefs.area(w.uuid, true)} thumbnail />
          ))}
          {!area.isPending && !walls.length ? (
            <AppText style={styles.note} color="textSecondary">{area.error ? 'Couldn’t load the featured walls.' : 'No featured walls match your filters.'}</AppText>
          ) : null}
        </>
      ) : null}
      {all || category === 'Routes' ? (
        <>
          <View style={styles.line}>
            <SectionTitle>Routes on Date Wall</SectionTitle>
            {all && climbs.length > 3 ? <SectionLink label={`All ${climbs.length}`} onPress={() => onPick('Routes')} /> : null}
          </View>
          {wall.isPending ? <SkeletonRows count={2} /> : null}
          {climbs.slice(0, all ? 3 : undefined).map((c) => (
            <LinkRow key={c.uuid} href={hrefs.climb(c.uuid)} title={c.name} subtitle={disciplineText(c.disciplines)}
              leading={<Thumbnail uuid={FEATURED_WALL.uuid} route={c.name} />} trailing={<GradePill grade={c.grade} />} />
          ))}
          {!wall.isPending && !climbs.length ? (
            <AppText style={styles.note} color="textSecondary">{wall.error ? 'Couldn’t load the featured routes.' : 'No featured routes match your filters.'}</AppText>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: Spacing.three + Spacing.one, marginVertical: Spacing.two },
  canyon: { borderRadius: 22, overflow: CLIP, padding: Spacing.three + Spacing.one, paddingTop: 74, alignItems: 'flex-end', flexDirection: 'row', gap: Spacing.two },
  copy: { flex: 1 },
  camera: { position: 'absolute', right: Spacing.three - Spacing.one, top: Spacing.three - Spacing.one },
  state: { fontWeight: '800', fontSize: 13, letterSpacing: 0.6, color: Guide.lime },
  name: { color: Guide.white, lineHeight: 60 },
  detail: { color: Guide.white, fontSize: 15, lineHeight: 20, fontWeight: '700' },
  line: { marginHorizontal: Spacing.three + Spacing.one, marginTop: Spacing.two, minHeight: TapTarget, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  note: { paddingHorizontal: Spacing.three },
});
