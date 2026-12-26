// The moderator account's Profile (#84): in place of Climbed, Saved and Scans,
// the band's numbers are tabs for what it published, what waits for review,
// and the walls it changed.
import Ionicons from '@expo/vector-icons/Ionicons';
import { type ReactNode, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { Difficulty, Spacing } from '@/constants/theme';
import { dayLabel, toDay } from '@/core/days';
import type { WallModel } from '@/core/database';
import { useArea } from '@/data/queries';
import { type EditedWall, type PublishedWall, useEditedWalls, useMyPublished, usePublishedWallList, useReviewQueue } from '@/data/review';
import { useTheme } from '@/hooks/use-theme';
import { Button } from '@/ui/components';
import { MotionPressable, PRESS } from '@/ui/motion';
import { ActivityChart } from '@/ui/profile/activity-chart';
import { GUTTER, type IconName, useTint } from '@/ui/profile/kit';
import type { BandStat } from '@/ui/profile/top';
import { type EditTarget, useEditOpener } from '@/ui/review/edit-on-laptop';
import { AppText } from '@/ui/text';

const PROGRESS_WIDTH = 110;
/** A row's corners while it's lifted under the mouse. */
const ROW_RADIUS = 12;

export type ModeratorTab = 'published' | 'waiting' | 'edited';

/**
 * The band's three numbers and which of their tabs is picked. Until one is
 * tapped, Waiting is picked while anything is queued, and Published otherwise.
 * Nothing is asked of the server unless `enabled`.
 */
export function useModeratorTabs(userId: string, enabled: boolean) {
  const [picked, setPicked] = useState<ModeratorTab | null>(null);
  const published = useMyPublished(userId, enabled).data;
  const queue = useReviewQueue(enabled).data;
  const edited = useEditedWalls(userId, enabled).walls;
  const stats: BandStat<ModeratorTab>[] = [
    { key: 'published', label: 'Published', value: published?.length },
    { key: 'waiting', label: 'Waiting', value: queue?.length, warn: true },
    { key: 'edited', label: 'Walls edited', value: edited?.length },
  ];
  const tab: ModeratorTab = picked ?? (queue && !queue.length ? 'published' : 'waiting');
  return { stats, tab, pick: (key: string) => setPicked(key as ModeratorTab) };
}

/** The picked tab's list. A row opens that model's editing page, or the laptop sheet on a phone. */
export function ModeratorDashboard({ userId, tab, wide }: { userId: string; tab: ModeratorTab; wide: boolean }) {
  const editor = useEditOpener();
  return (
    <>
      {tab === 'published' ? (
        <PublishedTab userId={userId} wide={wide} onOpen={editor.open} />
      ) : tab === 'waiting' ? (
        <WaitingTab wide={wide} onOpen={editor.open} />
      ) : (
        <EditedTab userId={userId} wide={wide} onOpen={editor.open} />
      )}
      {editor.sheet}
    </>
  );
}

/** A chart of the walls this account published, then every published wall, the latest published first. */
function PublishedTab({ userId, wide, onOpen }: { userId: string; wide: boolean; onOpen: (t: EditTarget) => void }) {
  const mine = useMyPublished(userId, true);
  const published = usePublishedWallList();
  const walls = published.walls ? newestFirst(published.walls) : undefined;
  return (
    <>
      <View style={!wide && styles.phoneInset}>
        {mine.data ? (
          <ActivityChart label="Walls you published" timestamps={mine.data} />
        ) : (
          <SectionStatus wide query={mine} />
        )}
      </View>
      <Heading label="Published walls" detail="Newest first" wide={wide} />
      {walls ? (
        walls.length ? (
          walls.map((wall, i) => <WallRow key={wall.model.id} wall={wall} first={i === 0} wide={wide} onOpen={onOpen} />)
        ) : (
          <Note wide={wide}>No published walls yet.</Note>
        )
      ) : (
        <SectionStatus wide={wide} query={published} />
      )}
    </>
  );
}

function WaitingTab({ wide, onOpen }: { wide: boolean; onOpen: (t: EditTarget) => void }) {
  const queue = useReviewQueue();
  return (
    <>
      <Heading label="Waiting for review" count={queue.data?.length} wide={wide} />
      {queue.data ? (
        queue.data.length ? (
          queue.data.map((model, i) => <QueueRow key={model.id} model={model} first={i === 0} wide={wide} onOpen={onOpen} />)
        ) : (
          <Note wide={wide}>Nothing to review. New models show up here once the team PC finishes them.</Note>
        )
      ) : (
        <SectionStatus wide={wide} query={queue} />
      )}
    </>
  );
}

function EditedTab({ userId, wide, onOpen }: { userId: string; wide: boolean; onOpen: (t: EditTarget) => void }) {
  const edited = useEditedWalls(userId, true);
  return (
    <>
      <Heading label="Walls you changed" detail="Latest first" wide={wide} />
      {edited.walls ? (
        edited.walls.length ? (
          edited.walls.map((wall, i) => <EditedRow key={wall.wallUuid} wall={wall} first={i === 0} wide={wide} onOpen={onOpen} />)
        ) : (
          <Note wide={wide}>No walls changed yet. Walls show up here once you draw a line or save a description.</Note>
        )
      ) : (
        <SectionStatus wide={wide} query={edited} />
      )}
    </>
  );
}

/**
 * The latest published first, by when each wall was first published, so a
 * clean-up doesn't move it up. Walls published before the date was kept go
 * last, by name.
 */
function newestFirst(walls: PublishedWall[]): PublishedWall[] {
  return [...walls].sort(
    (a, b) => (b.firstPublished ?? '').localeCompare(a.firstPublished ?? '') || (a.name ?? '').localeCompare(b.name ?? ''),
  );
}

/** "Dec 4", with the year once it isn't this one. */
function shortDate(timestamp: string): string {
  return dayLabel(toDay(new Date(timestamp)));
}

function Heading({ label, count, detail, wide }: { label: string; count?: number; detail?: string; wide: boolean }) {
  const amber = useTint(2);
  return (
    <View style={[styles.heading, wide ? styles.wideInset : styles.phoneInset]}>
      <View style={styles.headingLabel}>
        <AppText style={styles.headingText}>{label}</AppText>
        {count ? (
          <View style={[styles.count, { backgroundColor: amber.bg }]}>
            <AppText style={[styles.countText, { color: amber.text }]}>{count}</AppText>
          </View>
        ) : null}
      </View>
      {detail ? (
        <AppText type="small" color="textSecondary" style={styles.bold}>
          {detail}
        </AppText>
      ) : null}
    </View>
  );
}

function SectionStatus({ wide, query }: {
  wide: boolean;
  query: { error: Error | null; refetch: () => void; isFetching: boolean };
}) {
  if (!query.error) return <Note wide={wide}>Loading…</Note>;
  return (
    <View style={wide ? styles.wideInset : styles.phoneInset}>
      <AppText role="alert" color="danger" style={styles.note}>{query.error.message}</AppText>
      <Button label="Try again" icon="refresh" variant="secondary" size="small" busy={query.isFetching} onPress={() => query.refetch()} />
    </View>
  );
}

function Note({ children, wide }: { children: string; wide: boolean }) {
  return (
    <AppText color="textSecondary" style={[styles.note, wide ? styles.wideInset : styles.phoneInset]}>
      {children}
    </AppText>
  );
}

function QueueRow({ model, first, wide, onOpen }: { model: WallModel; first: boolean; wide: boolean; onOpen: (t: EditTarget) => void }) {
  const area = useArea(model.wall_uuid);
  const name = area.data?.name ?? (area.isPending ? 'Loading…' : 'Unknown wall');
  return (
    <Row
      icon="hourglass-outline"
      band={2}
      name={name}
      version={model.version}
      action="Review"
      first={first}
      wide={wide}
      onPress={() => onOpen({ modelId: model.id, wall: area.data?.name ?? 'this wall', version: model.version })}>
      <AppText type="small" color="textSecondary" numberOfLines={1}>
        {`${(model.bytes / 1e6).toFixed(1)} MB · made ${shortDate(model.created_at)}`}
      </AppText>
    </Row>
  );
}

function WallRow({ wall, first, wide, onOpen }: { wall: PublishedWall; first: boolean; wide: boolean; onOpen: (t: EditTarget) => void }) {
  const theme = useTheme();
  const known = wall.total != null && wall.drawn != null;
  const done = known && wall.drawn! >= wall.total!;
  const share = known && wall.total ? Math.min(1, wall.drawn! / wall.total) : done ? 1 : 0;
  return (
    <Row
      icon={done ? 'checkmark-circle' : 'cube-outline'}
      band={done ? 0 : 1}
      name={wall.name ?? 'Loading…'}
      version={wall.model.version}
      action="Edit"
      first={first}
      wide={wide}
      onPress={() => onOpen({ modelId: wall.model.id, wall: wall.name ?? 'this wall', version: wall.model.version })}>
      {wall.firstPublished ? (
        <AppText type="small" color="textSecondary" numberOfLines={1}>
          {`Published ${shortDate(wall.firstPublished)}`}
        </AppText>
      ) : null}
      {known ? (
        <View style={styles.progress}>
          <View style={[styles.track, { backgroundColor: theme.backgroundElement }]}>
            <View style={[styles.fill, { width: `${share * 100}%`, backgroundColor: Difficulty[done ? 0 : 1].mark }]} />
          </View>
          <AppText type="small" color="textSecondary" numberOfLines={1} style={styles.shrink}>
            {`${wall.drawn} of ${wall.total} routes drawn`}
          </AppText>
        </View>
      ) : (
        <AppText type="small" color="textSecondary" numberOfLines={1}>
          Counting routes…
        </AppText>
      )}
    </Row>
  );
}

/** A wall this account changed: a small tag for each kind of change, then when. */
function EditedRow({ wall, first, wide, onOpen }: { wall: EditedWall; first: boolean; wide: boolean; onOpen: (t: EditTarget) => void }) {
  const model = wall.model;
  const lines = wall.lines
    ? `${wall.lines} ${wall.lines === 1 ? 'line' : 'lines'}${wall.linesOn != null ? ` on v${wall.linesOn}` : ''}`
    : null;
  const when =
    wall.descriptionAt && wall.linesAt
      ? `Description ${shortDate(wall.descriptionAt)} · lines ${shortDate(wall.linesAt)}`
      : `Last change ${shortDate(wall.changedAt)}`;
  return (
    <Row
      icon="create-outline"
      band={null}
      name={wall.name ?? 'Loading…'}
      action={model ? 'Open' : undefined}
      first={first}
      wide={wide}
      onPress={model ? () => onOpen({ modelId: model.id, wall: wall.name ?? 'this wall', version: model.version }) : undefined}>
      <View style={styles.tags}>
        {wall.descriptionAt ? <Tag icon="document-text-outline" label="Description" /> : null}
        {lines ? <Tag icon="pencil-outline" label={lines} /> : null}
      </View>
      <AppText type="small" color="textSecondary" numberOfLines={1}>
        {when}
      </AppText>
    </Row>
  );
}

function Tag({ icon, label }: { icon: IconName; label: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.tag, { backgroundColor: theme.backgroundElement }]}>
      <Ionicons name={icon} size={13} color={theme.textSecondary} />
      <AppText numberOfLines={1} style={[styles.tagText, { color: theme.textSecondary }]}>
        {label}
      </AppText>
    </View>
  );
}

/**
 * A row: a round icon, tinted in a difficulty color or plain grey with a null
 * `band`, then "Name v2" over `children`, then the action word in the accent
 * color. Without an action it's only words. One that opens lifts a little
 * under the mouse, with its action nudging forward.
 */
function Row({
  icon,
  band,
  name,
  version,
  action,
  first,
  wide,
  onPress,
  children,
}: {
  icon: IconName;
  band: 0 | 1 | 2 | null;
  name: string;
  version?: number;
  action?: string;
  first: boolean;
  wide: boolean;
  onPress?: () => void;
  children: ReactNode;
}) {
  const theme = useTheme();
  const tinted = useTint(band ?? 0);
  const tint = band == null ? { bg: theme.backgroundElement, text: theme.textSecondary } : tinted;
  const line = { borderColor: theme.border };
  const opens = onPress != null;
  return (
    <MotionPressable
      role={action ? 'link' : undefined}
      accessibilityLabel={`${action ? `${action} ` : ''}${name}${version == null ? '' : ` v${version}`}`}
      disabled={!opens}
      onPress={onPress}
      press={opens ? PRESS.row : 1}
      lift={opens ? 1.5 : 0}
      shadow={opens ? '0 4px 14px rgba(0, 0, 0, 0.08)' : undefined}
      radius={ROW_RADIUS}
      style={({ hovered, pressed }) => [
        styles.row,
        wide ? styles.wideRow : styles.phoneInset,
        line,
        first && styles.firstRow,
        opens && hovered && [styles.rowHover, { backgroundColor: `${theme.backgroundElement}99` }],
        opens && pressed && { backgroundColor: theme.backgroundElement },
      ]}>
      {({ by }) => (
        <>
          <View style={[styles.dot, { backgroundColor: tint.bg }]}>
            <Ionicons name={icon} size={18} color={tint.text} />
          </View>
          <View style={styles.text}>
            <AppText numberOfLines={1} style={styles.title}>
              {name}
              {version == null ? null : <AppText color="textSecondary" style={styles.version}>{` v${version}`}</AppText>}
            </AppText>
            {children}
          </View>
          {action ? (
            <Animated.View style={[styles.action, { transform: [{ translateX: by(4) }] }]}>
              <AppText style={[styles.bold, { color: theme.accent }]}>{action}</AppText>
              <Ionicons name="chevron-forward" size={16} color={theme.accent} />
            </Animated.View>
          ) : null}
        </>
      )}
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  bold: { fontWeight: '600' },
  shrink: { flexShrink: 1 },
  phoneInset: { paddingHorizontal: GUTTER },
  wideInset: { paddingHorizontal: 0 },
  heading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingTop: Spacing.three + Spacing.half,
    paddingBottom: Spacing.one + Spacing.half,
  },
  headingLabel: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two - Spacing.half },
  headingText: { fontWeight: '700' },
  count: { minWidth: 22, height: 20, paddingHorizontal: Spacing.two - Spacing.half, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  countText: { fontSize: 13, lineHeight: 18, fontWeight: '700' },
  note: { paddingVertical: Spacing.two },
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - Spacing.one,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  wideRow: { paddingHorizontal: Spacing.one },
  rowHover: { borderRadius: ROW_RADIUS },
  firstRow: { borderTopWidth: StyleSheet.hairlineWidth },
  dot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
  title: { fontWeight: '600' },
  version: { fontWeight: '400' },
  // The words drop under the bar when a long count doesn't fit beside it.
  progress: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.two, marginTop: Spacing.one },
  track: { width: PROGRESS_WIDTH, height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  action: { flexDirection: 'row', alignItems: 'center', gap: Spacing.half },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one + 1, marginTop: Spacing.one, marginBottom: Spacing.half },
  tag: { height: 22, flexDirection: 'row', alignItems: 'center', gap: Spacing.one, paddingHorizontal: Spacing.two, borderRadius: 11 },
  tagText: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
});
