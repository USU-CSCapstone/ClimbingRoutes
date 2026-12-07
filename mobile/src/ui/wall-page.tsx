import { type Href, Redirect } from 'expo-router';
import { Animated, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { hasFilters } from '@/core/filters';
import type { Area, Uuid } from '@/core/types';
import { useFilters } from '@/data/filters';
import { useHasModel, useLatestModel } from '@/data/models';
import {
  Breadcrumb,
  Chips,
  contentWidth,
  disciplineText,
  Loading,
  Message,
  PageTitle,
  SectionHeader,
} from '@/ui/components';
import { FilterBar } from '@/ui/filters';
import { useHrefs } from '@/ui/nav';
import { WallRouteRow } from '@/ui/rows';
import { ScanCard } from '@/ui/scan/scan-card';
import { AppText } from '@/ui/text';
import { TopBar, usePageScroll } from '@/ui/top-bar';
import { WallCard } from '@/ui/wall-card';
import { GradeBar } from '@/ui/wall/parts';
import type { ShownRoute } from '@/ui/wall/types';
import { useWall } from '@/ui/wall/use-wall';

/** How tall the 3D card is at the top of the page. */
const HERO_HEIGHT = 216;

/**
 * A wall's page, the same for every wall: its facts, then a large card that
 * opens it in 3D, or offers to scan it when it has no model yet, then its
 * routes, left to right. Each route opens its own page.
 */
export function WallPage({ uuid }: { uuid: Uuid }) {
  const hrefs = useHrefs();
  const page = usePageScroll();
  const hasModel = useHasModel(uuid);
  const model = useLatestModel(uuid);
  const { area, routes, linesKnown, facts, routesMessage } = useWall(uuid, model.data?.id ?? undefined, null);
  const parent = area.data?.path.at(-1);
  const up = (parent ? hrefs.area(parent.uuid) : '/(tabs)/(explore)/explore') as Href;

  let body;
  if (area.isPending) body = <Loading />;
  else if (area.error) body = <Message icon="cloud-offline-outline" title="Couldn't load this wall" detail={area.error.message} />;
  else if (!area.data) body = <Message icon="help-circle-outline" title="Wall not found" />;
  // Not a wall after all: list what's in the area instead.
  else if (!area.data.isLeaf && !hasModel) return <Redirect href={hrefs.area(uuid)} />;
  else {
    body = (
      <Animated.FlatList
        {...page}
        data={routes}
        keyExtractor={(r) => r.uuid}
        ListHeaderComponent={
          <WallHeader area={area.data} routes={routes} facts={facts} hasModel={hasModel} linesKnown={linesKnown} message={routesMessage} />
        }
        renderItem={({ item }) => (
          <WallRouteRow
            route={item}
            linesKnown={linesKnown}
            subtitle={routeLine(item, linesKnown)}
            href={hrefs.climb(item.uuid)}
          />
        )}
        contentContainerStyle={styles.list}
      />
    );
  }

  return (
    <View style={styles.page}>
      <TopBar title={area.data?.name} scrollY={page.scrollY} up={up} />
      {body}
    </View>
  );
}

function WallHeader({
  area,
  routes,
  facts,
  hasModel,
  linesKnown,
  message,
}: {
  area: Area;
  routes: ShownRoute[];
  facts: string[];
  hasModel: boolean;
  linesKnown: boolean;
  message: string | null;
}) {
  const filtered = hasFilters(useFilters());
  const hidden = routes.filter((r) => r.dimmed).length;
  const drawn = routes.filter((r) => r.line).length;
  const ordered = area.climbs.some((c) => c.leftRightIndex != null);
  return (
    <View>
      <View style={styles.header}>
        {area.path.length > 0 ? <Breadcrumb path={area.path} /> : null}
        <PageTitle>{area.name}</PageTitle>
        <Chips labels={facts} />
        <GradeBar routes={routes} />
        {area.description ? (
          <AppText numberOfLines={4} style={styles.description}>
            {area.description}
          </AppText>
        ) : null}
      </View>
      <View style={styles.hero}>
        {hasModel ? (
          <WallCard
            uuid={area.uuid}
            width="100%"
            height={HERO_HEIGHT}
            label={{
              title: 'Open the 3D wall',
              detail: linesKnown ? (drawn === 1 ? '1 route drawn on the rock' : `${drawn} routes drawn on the rock`) : 'Its routes, drawn on the rock',
            }}
          />
        ) : area.isBoulder ? null : (
          <ScanCard wallUuid={area.uuid} />
        )}
      </View>
      <FilterBar style={styles.filters} />
      <SectionHeader
        title="Routes"
        detail={filtered && hidden > 0 ? `${hidden} don't match` : ordered ? 'Left to right' : undefined}
        style={styles.sectionHeader}
      />
      {message ? (
        <AppText color="textSecondary" style={styles.message}>
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

/** The line under a route's name: its type, and whether it's drawn on the 3D wall. */
function routeLine(route: ShownRoute, linesKnown: boolean): string {
  return [disciplineText(route.disciplines), route.line ? 'In 3D' : linesKnown ? 'Not drawn yet' : null]
    .filter(Boolean)
    .join(' · ');
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  list: { ...contentWidth, paddingBottom: Spacing.five },
  header: { paddingHorizontal: Spacing.three, gap: Spacing.three - Spacing.one, paddingTop: Spacing.one },
  description: { fontSize: 16, lineHeight: 23 },
  hero: { paddingHorizontal: Spacing.three, marginTop: Spacing.four - Spacing.one },
  filters: { marginTop: Spacing.four },
  sectionHeader: { paddingHorizontal: Spacing.three, marginTop: Spacing.four, marginBottom: Spacing.one },
  message: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.three },
});
