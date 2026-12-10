import { type Href, Stack } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import type { WallModel } from '@/core/database';
import { useArea } from '@/data/queries';
import { type PublishedWall, usePublishedWallList, useReviewQueue } from '@/data/review';
import { LinkRow, Loading, Message } from '@/ui/components';
import { modelSummary } from '@/ui/review/model-summary';
import { AppText } from '@/ui/text';

/**
 * /moderate: the review queue, models the team PC made that are waiting for
 * the moderator, then every published wall, to reopen and fix its lines or text.
 */
export default function ReviewQueueScreen() {
  const queue = useReviewQueue();
  const published = usePublishedWallList();

  let body;
  if (queue.isPending) body = <Loading />;
  else if (queue.error) body = <Message title="Couldn't load the queue" detail={queue.error.message} />;
  else {
    body = (
      <ScrollView contentContainerStyle={styles.list}>
        <AppText type="label" color="textSecondary" style={styles.label}>
          {`Waiting for review · ${queue.data.length}`}
        </AppText>
        {queue.data.length ? (
          queue.data.map((model) => <QueueRow key={model.id} model={model} />)
        ) : (
          <AppText color="textSecondary" style={styles.note}>
            Nothing to review. New models show up here once the team PC finishes them.
          </AppText>
        )}
        <AppText type="label" color="textSecondary" style={styles.label}>
          {published.walls ? `Published walls · ${published.walls.length}` : 'Published walls'}
        </AppText>
        {published.walls ? (
          published.walls.map((wall) => <PublishedRow key={wall.model.id} wall={wall} />)
        ) : (
          <AppText color={published.error ? 'danger' : 'textSecondary'} style={styles.note}>
            {published.error ? published.error.message : 'Loading…'}
          </AppText>
        )}
      </ScrollView>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Review queue' }} />
      {body}
    </>
  );
}

function QueueRow({ model }: { model: WallModel }) {
  const area = useArea(model.wall_uuid);
  return (
    <LinkRow
      href={`/moderate/${model.id}` as Href}
      title={area.data?.name ?? (area.isPending ? 'Loading…' : 'Unknown wall')}
      subtitle={modelSummary(model)}
    />
  );
}

/** A published wall: its name, then "v2 · 9 of 12 routes drawn". Opens that version's review page. */
function PublishedRow({ wall }: { wall: PublishedWall }) {
  const version = `v${wall.model.version}`;
  return (
    <LinkRow
      href={`/moderate/${wall.model.id}` as Href}
      title={wall.name ?? 'Loading…'}
      subtitle={wall.total == null ? version : `${version} · ${wall.drawn} of ${wall.total} routes drawn`}
    />
  );
}

const styles = StyleSheet.create({
  list: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingBottom: Spacing.four },
  label: { paddingHorizontal: Spacing.three, paddingTop: Spacing.four, paddingBottom: Spacing.one },
  note: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
});
