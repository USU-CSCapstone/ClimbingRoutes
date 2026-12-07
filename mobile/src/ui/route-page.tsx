import { type Href, router } from 'expo-router';
import { Animated, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import type { Uuid } from '@/core/types';
import { useHasModel } from '@/data/models';
import { useClimb } from '@/data/queries';
import { ClimbFacts, ClimbText } from '@/ui/climb-details';
import {
  Breadcrumb,
  Button,
  contentWidth,
  disciplineText,
  GradePill,
  IconTile,
  LinkRow,
  Loading,
  Message,
  PageTitle,
} from '@/ui/components';
import { useHrefs, wallHref } from '@/ui/nav';
import { AppText } from '@/ui/text';
import { TopBar, usePageScroll } from '@/ui/top-bar';

/**
 * A route's page: its name and grade, what OpenBeta knows about it with the
 * description first, and the way to its wall, in 3D when the wall has a model.
 */
export function RoutePage({ uuid }: { uuid: Uuid }) {
  const { data: climb, isPending, error } = useClimb(uuid);
  const hrefs = useHrefs();
  const page = usePageScroll();
  const wall = climb?.path.at(-1);
  const hasModel = useHasModel(wall?.uuid);
  const up = (wall ? hrefs.wall(wall.uuid) : '/(tabs)/(explore)/explore') as Href;

  let body;
  if (isPending) body = <Loading />;
  else if (error) body = <Message icon="cloud-offline-outline" title="Couldn't load this route" detail={error.message} />;
  else if (!climb) body = <Message icon="help-circle-outline" title="Route not found" />;
  else {
    const kind = disciplineText(climb.disciplines);
    body = (
      <Animated.ScrollView {...page} contentContainerStyle={styles.content}>
        <View style={styles.top}>
          <Breadcrumb path={climb.path} endsAtWall />
          <View style={styles.titleRow}>
            <PageTitle style={styles.title}>{climb.name}</PageTitle>
            <GradePill grade={climb.grade} large />
          </View>
          {kind ? (
            <AppText color="textSecondary" style={styles.kind}>
              {wall ? `${kind} on ${wall.name}` : kind}
            </AppText>
          ) : null}
        </View>
        {wall && hasModel ? (
          <Button label="See it on the 3D wall" icon="cube-outline" onPress={() => router.push(wallHref(wall.uuid, climb.uuid))} />
        ) : null}
        <ClimbFacts climb={climb} />
        <ClimbText climb={climb} />
        {wall ? (
          <View style={styles.wall}>
            <LinkRow
              href={hrefs.wall(wall.uuid)}
              leading={<IconTile icon={hasModel ? 'cube' : 'flag-outline'} tone={hasModel ? 'model' : 'plain'} />}
              title={wall.name}
              subtitle={hasModel ? 'Its routes, and the wall in 3D' : 'Its routes, left to right'}
              divider={false}
            />
          </View>
        ) : null}
        <AppText type="small" color="textSecondary">
          Route data from OpenBeta (CC0)
        </AppText>
      </Animated.ScrollView>
    );
  }

  return (
    <View style={styles.page}>
      <TopBar title={climb?.name} scrollY={page.scrollY} up={up} />
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { ...contentWidth, paddingHorizontal: Spacing.three, paddingTop: Spacing.one, paddingBottom: Spacing.five, gap: Spacing.four },
  top: { gap: Spacing.three - Spacing.one },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  title: { flex: 1 },
  kind: { fontSize: 16.5, lineHeight: 22, marginTop: -Spacing.one },
  // The row reaches the page's edges, as in a list.
  wall: { marginHorizontal: -Spacing.three },
});
