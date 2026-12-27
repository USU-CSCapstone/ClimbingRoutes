import { Redirect, router, useNavigation } from 'expo-router';
import { useEffect } from 'react';
import { Animated, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { ROOT_AREA } from '@/core/config';
import { hasFilters, matchesClimb } from '@/core/filters';
import type { Area, AreaSummary, ClimbSummary, Uuid } from '@/core/types';
import { useFilters } from '@/data/filters';
import { useUserLocation } from '@/data/location';
import { usePublishedWalls } from '@/data/models';
import { shownArea, useArea, useChildStats } from '@/data/queries';
import {
  Breadcrumb,
  climbCount,
  contentWidth,
  count,
  disciplineText,
  Facts,
  GradePill,
  LinkRow,
  Loading,
  LongText,
  Message,
  PageTitle,
  SectionHeader,
  TopoNumber,
} from '@/ui/components';
import { FilterBar } from '@/ui/filters';
import { EXPLORE, useHrefs, wallHref } from '@/ui/nav';
import { GuideTitle } from '@/ui/guide/controls';
import { CanyonCard } from '@/ui/guide/discover';
import { CANYON } from '@/ui/guide/media';
import { PlaceRow } from '@/ui/rows';
import { TopBar, usePageScroll } from '@/ui/top-bar';
import { CARD_WIDTH, WallCard } from '@/ui/wall-card';

type Item =
  | { kind: 'area'; area: AreaSummary }
  | { kind: 'climb'; climb: ClimbSummary; number: number };

/**
 * One page for every level above the walls: its walls and sub-areas, with any
 * that have a 3D model as large cards first. A wall has its own page, so a link
 * that turns out to be a wall goes there. `root` is the top of Explore, which is
 * the USA's page: it's a tab's own page, so its title sits at the top with no Back.
 */
export function AreaView({ uuid, root }: { uuid: Uuid; root?: boolean }) {
  const { data: area, isPending, error, refetch, isRefetching } = useArea(uuid);
  const hrefs = useHrefs();
  const filters = useFilters();
  const { location } = useUserLocation();
  const stats = useChildStats(uuid);
  const page = usePageScroll();
  const navigation = useNavigation();
  const parent = area?.path.at(-1);
  const up = parent ? hrefs.area(parent.uuid) : EXPLORE;

  // A link that turns out to lead to a wall: this page steps out of the way and the wall's opens,
  // as if the link had gone straight there. The wall's page is over the tabs, so it can't simply
  // take this one's place.
  const wall = area?.isLeaf ? area.uuid : null;
  useEffect(() => {
    if (!wall) return;
    if ((navigation.getState()?.index ?? 0) > 0) {
      navigation.goBack();
      router.push(wallHref(wall));
    } else {
      router.replace(wallHref(wall));
    }
  }, [wall, navigation]);

  // The USA has one page, and it's Explore.
  if (!root && uuid === ROOT_AREA.uuid) return <Redirect href={EXPLORE} />;

  let body;
  if (isPending) body = <Loading />;
  else if (error && !area) {
    body = (
      <Message icon="cloud-offline-outline" title="Couldn't load this area" detail={error.message} onRetry={() => refetch()} retrying={isRefetching} />
    );
  } else if (!area) body = <Message icon="help-circle-outline" title="Area not found" />;
  else if (area.isLeaf) body = <Loading />;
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
              thumbnail={area.uuid === CANYON.uuid}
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
      {root ? <GuideTitle title="Explore" /> : <TopBar title={area?.name} scrollY={page.scrollY} up={up} />}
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
  const facts = [
    climbCount(area.totalClimbs),
    walls ? count(walls, 'wall') : null,
    areas ? count(areas, 'area') : null,
    inThreeD.length ? `${inThreeD.length} in 3D` : null,
  ].filter((f): f is string => f != null);
  return (
    <View>
      {root ? null : (
        <View style={styles.header}>
          {area.path.length > 0 ? <Breadcrumb path={area.path} /> : null}
          <PageTitle>{area.name}</PageTitle>
          <Facts facts={facts} />
          {area.description ? <LongText text={area.description} /> : null}
        </View>
      )}
      {inThreeD.length ? <ThreeDRail walls={inThreeD} /> : null}
      {root ? <CanyonCard /> : null}
      <FilterBar style={root ? styles.rootFilters : styles.filters} />
      <SectionHeader
        title={root ? 'States' : area.climbs.length ? 'Routes' : 'Walls and areas'}
        detail={filtered && hidden > 0 ? `${hidden} hidden by filters` : undefined}
        style={styles.sectionHeader}
      />
    </View>
  );
}

/** Walls here that have a 3D model, as Home's large cards, side by side. */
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
        style={styles.scroller}
        contentContainerStyle={styles.railCards}>
        {walls.map((w) => (
          // This is the page of the area they're in, so the cards leave where they are unsaid.
          <WallCard key={w.uuid} uuid={w.uuid} width={width} height={220} showPlace={false} />
        ))}
      </ScrollView>
    </View>
  );
}

const RAIL_GAP = Spacing.three - Spacing.one;

const styles = StyleSheet.create({
  page: { flex: 1 },
  list: { ...contentWidth, paddingBottom: Spacing.five },
  header: { paddingHorizontal: Spacing.three, gap: Spacing.three - Spacing.one, paddingTop: Spacing.one },
  rail: { marginTop: Spacing.four },
  railHeader: { paddingHorizontal: Spacing.three, marginBottom: Spacing.three - Spacing.one },
  scroller: { marginVertical: -Spacing.two },
  railCards: { paddingVertical: Spacing.two, gap: RAIL_GAP, paddingHorizontal: Spacing.three },
  filters: { marginTop: Spacing.four },
  rootFilters: { marginTop: Spacing.three - Spacing.one },
  sectionHeader: { paddingHorizontal: Spacing.three, marginTop: Spacing.four, marginBottom: Spacing.one },
});
