import { type Href, Redirect } from 'expo-router';
import { useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { hasFilters, matchesClimb } from '@/core/filters';
import type { Area, AreaSummary, ClimbSummary, Uuid } from '@/core/types';
import { useFilters } from '@/data/filters';
import { useUserLocation } from '@/data/location';
import { usePublishedWalls } from '@/data/models';
import { shownArea, useArea, useChildStats } from '@/data/queries';
import {
  Breadcrumb,
  Chips,
  climbCount,
  contentWidth,
  count,
  disciplineText,
  GradePill,
  LinkRow,
  Loading,
  Message,
  PageTitle,
  SectionHeader,
  TopoNumber,
} from '@/ui/components';
import { FilterBar } from '@/ui/filters';
import { useHrefs } from '@/ui/nav';
import { PlaceRow } from '@/ui/rows';
import { AppText } from '@/ui/text';
import { TopBar, usePageScroll } from '@/ui/top-bar';
import { CARD_WIDTH, WallCard } from '@/ui/wall-card';

type Item =
  | { kind: 'area'; area: AreaSummary }
  | { kind: 'climb'; climb: ClimbSummary; number: number };

/** Long descriptions start folded to this many characters' worth of lines. */
const LONG_DESCRIPTION = 240;

/**
 * One page for every level above the walls: its walls and sub-areas, with any
 * that open in 3D as large cards first. A wall has its own page, so a link that
 * turns out to be a wall goes there. `root` is the top of Explore.
 */
export function AreaView({ uuid, root }: { uuid: Uuid; root?: boolean }) {
  const { data: area, isPending, error, refetch, isRefetching } = useArea(uuid);
  const hrefs = useHrefs();
  const filters = useFilters();
  const { location } = useUserLocation();
  const stats = useChildStats(uuid);
  const page = usePageScroll();
  const title = root ? 'Explore' : (area?.name ?? '');
  const parent = area?.path.at(-1);
  const up = (parent ? hrefs.area(parent.uuid) : '/(tabs)/(explore)/explore') as Href;

  let body;
  if (isPending) body = <Loading />;
  else if (error) body = <Message icon="cloud-offline-outline" title="Couldn't load this area" detail={error.message} />;
  else if (!area) body = <Message icon="help-circle-outline" title="Area not found" />;
  else if (area.isLeaf) return <Redirect href={hrefs.wall(area.uuid)} />;
  else {
    // Routes keep their topo number when others are filtered out.
    const items: Item[] = [
      ...area.children
        .filter((a) => shownArea(a, stats?.[a.uuid] ?? null, filters, location))
        .map((a) => ({ kind: 'area' as const, area: a })),
      ...area.climbs
        .map((c, i) => ({ kind: 'climb' as const, climb: c, number: i + 1 }))
        .filter((item) => matchesClimb(item.climb, filters)),
    ];
    const hidden = area.children.length + area.climbs.length - items.length;
    body = (
      <Animated.FlatList
        {...page}
        data={items}
        keyExtractor={(item) => (item.kind === 'area' ? item.area.uuid : item.climb.uuid)}
        ListHeaderComponent={<AreaHeader area={area} root={root} hidden={hidden} />}
        ListEmptyComponent={
          hidden > 0 ? (
            <Message icon="options-outline" title="Nothing matches your filters" detail="Change or clear the filters to see more." />
          ) : (
            <Message icon="leaf-outline" title="Nothing here yet" detail="OpenBeta has no walls or routes listed here." />
          )
        }
        contentContainerStyle={styles.list}
        onRefresh={refetch}
        refreshing={isRefetching}
        renderItem={({ item }) =>
          item.kind === 'area' ? (
            <PlaceRow
              uuid={item.area.uuid}
              name={item.area.name}
              totalClimbs={item.area.totalClimbs}
              isLeaf={item.area.isLeaf}
              href={hrefs.area(item.area.uuid, item.area.isLeaf)}
            />
          ) : (
            <LinkRow
              href={hrefs.climb(item.climb.uuid)}
              leading={<TopoNumber n={item.number} />}
              title={item.climb.name}
              subtitle={disciplineText(item.climb.disciplines)}
              trailing={<GradePill grade={item.climb.grade} />}
            />
          )
        }
      />
    );
  }

  return (
    <View style={styles.page}>
      <TopBar title={title} scrollY={page.scrollY} up={root ? undefined : up} />
      {body}
    </View>
  );
}

function AreaHeader({ area, root, hidden }: { area: Area; root?: boolean; hidden: number }) {
  const filtered = hasFilters(useFilters());
  const published = usePublishedWalls().data;
  const walls = area.children.filter((c) => c.isLeaf).length;
  const areas = area.children.length - walls;
  const inThreeD = area.children.filter((c) => published?.has(c.uuid));
  const facts = root
    ? [climbCount(area.totalClimbs)]
    : [
        climbCount(area.totalClimbs),
        walls ? count(walls, 'wall') : null,
        areas ? count(areas, 'area') : null,
        inThreeD.length ? `${inThreeD.length} in 3D` : null,
      ].filter((f): f is string => f != null);
  return (
    <View>
      <View style={styles.header}>
        {area.path.length > 0 ? <Breadcrumb path={area.path} /> : null}
        <PageTitle>{root ? 'Explore' : area.name}</PageTitle>
        {root ? (
          <AppText color="textSecondary" style={styles.lead}>
            {`${climbCount(area.totalClimbs)} across the USA, from OpenBeta.`}
          </AppText>
        ) : (
          <Chips labels={facts} />
        )}
        {!root && area.description ? <Description text={area.description} /> : null}
      </View>
      {inThreeD.length ? <ThreeDRail walls={inThreeD} /> : null}
      <FilterBar style={styles.filters} />
      <SectionHeader
        title={root ? 'States' : area.climbs.length ? 'Routes' : 'Walls and areas'}
        detail={filtered && hidden > 0 ? `${hidden} hidden by filters` : undefined}
        style={styles.sectionHeader}
      />
    </View>
  );
}

/** Walls here that open in 3D, as Home's large cards, side by side. */
function ThreeDRail({ walls }: { walls: AreaSummary[] }) {
  const screen = useWindowDimensions();
  const width = Math.min(CARD_WIDTH, Math.round(Math.min(screen.width, MaxContentWidth) * 0.86));
  return (
    <View style={styles.rail}>
      <SectionHeader title="In 3D" detail={walls.length === 1 ? '1 wall' : `${walls.length} walls`} style={styles.railHeader} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={width + RAIL_GAP}
        contentContainerStyle={styles.railCards}>
        {walls.map((w) => (
          <WallCard key={w.uuid} uuid={w.uuid} width={width} height={220} />
        ))}
      </ScrollView>
    </View>
  );
}

/** The area's description, folded to a few lines when it's long. */
function Description({ text }: { text: string }) {
  const long = text.length > LONG_DESCRIPTION;
  const [open, setOpen] = useState(false);
  return (
    <Pressable disabled={!long} onPress={() => setOpen((o) => !o)} accessibilityRole={long ? 'button' : undefined}>
      <AppText numberOfLines={long && !open ? 4 : undefined} style={styles.description}>
        {text}
      </AppText>
      {long ? (
        <AppText color="accent" style={styles.more}>
          {open ? 'Less' : 'More'}
        </AppText>
      ) : null}
    </Pressable>
  );
}

const RAIL_GAP = Spacing.three - Spacing.one;

const styles = StyleSheet.create({
  page: { flex: 1 },
  list: { ...contentWidth, paddingBottom: Spacing.five },
  header: { paddingHorizontal: Spacing.three, gap: Spacing.three - Spacing.one, paddingTop: Spacing.one },
  lead: { fontSize: 16, lineHeight: 22, marginTop: -Spacing.one },
  description: { fontSize: 16, lineHeight: 23 },
  more: { fontSize: 15, lineHeight: 20, fontWeight: '600', marginTop: Spacing.one },
  rail: { marginTop: Spacing.four },
  railHeader: { paddingHorizontal: Spacing.three, marginBottom: Spacing.three - Spacing.one },
  railCards: { gap: RAIL_GAP, paddingHorizontal: Spacing.three },
  filters: { marginTop: Spacing.four },
  sectionHeader: { paddingHorizontal: Spacing.three, marginTop: Spacing.four, marginBottom: Spacing.one },
});
