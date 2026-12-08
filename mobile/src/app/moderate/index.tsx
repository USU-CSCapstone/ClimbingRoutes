import type { Href } from 'expo-router';
import { Animated, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import type { WallModel } from '@/core/database';
import { useArea } from '@/data/queries';
import { useReviewQueue } from '@/data/review';
import { useTheme } from '@/hooks/use-theme';
import { contentWidth, count, IconTile, LinkRow, Loading, Message, PageTitle, SectionHeader } from '@/ui/components';
import { backOr } from '@/ui/nav';
import { modelSummary } from '@/ui/review/model-summary';
import { TopBar, usePageScroll } from '@/ui/top-bar';

/** /moderate: the review queue, models the team PC made that are waiting for the moderator. */
export default function ReviewQueueScreen() {
  const theme = useTheme();
  const queue = useReviewQueue();
  const { scrollY, onScroll, scrollEventThrottle } = usePageScroll();

  let body;
  if (queue.isPending) body = <Loading />;
  else if (queue.error) body = <Message icon="cloud-offline-outline" title="Couldn't load the queue" detail={queue.error.message} />;
  else {
    body = (
      <Animated.FlatList
        onScroll={onScroll}
        scrollEventThrottle={scrollEventThrottle}
        data={queue.data}
        keyExtractor={(model) => model.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <PageTitle>Review queue</PageTitle>
            {queue.data.length ? <SectionHeader title="Waiting for review" detail={count(queue.data.length, 'model')} style={styles.section} /> : null}
          </View>
        }
        ListEmptyComponent={
          <Message icon="checkmark-circle-outline" title="Nothing to review" detail="New models show up here once the team PC finishes them." />
        }
        renderItem={({ item }) => <QueueRow model={item} />}
      />
    );
  }

  return (
    <View style={[styles.page, { backgroundColor: theme.background }]}>
      {/* Opened from Settings, which is where Back returns. */}
      <TopBar title="Review queue" scrollY={scrollY} onBack={() => backOr('/settings')} />
      {body}
    </View>
  );
}

function QueueRow({ model }: { model: WallModel }) {
  const area = useArea(model.wall_uuid);
  return (
    <LinkRow
      href={`/moderate/${model.id}` as Href}
      // The same dark cube as every wall with a model.
      leading={<IconTile icon="cube" tone="model" />}
      title={area.data?.name ?? (area.isPending ? 'Loading…' : 'Unknown wall')}
      subtitle={modelSummary(model)}
    />
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  list: { ...contentWidth, flexGrow: 1, paddingBottom: Spacing.five },
  header: { paddingHorizontal: Spacing.three, paddingTop: Spacing.one },
  section: { marginTop: Spacing.four, marginBottom: Spacing.one },
});
