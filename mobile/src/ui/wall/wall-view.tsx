import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { hasFilters } from '@/core/filters';
import { modelUrl, type PublishedModel } from '@/core/models';
import type { Area, Uuid } from '@/core/types';
import { useProfile } from '@/data/auth';
import { useFilters } from '@/data/filters';
import { useTheme } from '@/hooks/use-theme';
import { BackButton, Button, contentWidth, IconButton, LongText, PageTitle, SectionHeader } from '@/ui/components';
import { FilterBar, openFilters } from '@/ui/filters';
import { Display } from '@/ui/kit';
import { areaHref } from '@/ui/nav';
import { useEditOpener } from '@/ui/review/edit-on-laptop';
import { ScanCard } from '@/ui/scan/scan-card';
import { AppText } from '@/ui/text';
import { TopBar, usePageScroll } from '@/ui/top-bar';
import { ModelLayer, type ModelStatus, VIEWER_BACKGROUND } from '@/ui/wall/model-layer';
import { GlassButton, GradeBar, OnModel, WallFacts } from '@/ui/wall/parts';
import { RouteDetailsSheet } from '@/ui/wall/route-details';
import { RouteList } from '@/ui/wall/route-list';
import { RouteOpen } from '@/ui/wall/route-open';
import { RouteStrip, stripHeight } from '@/ui/wall/route-strip';
import type { ShownRoute, WallInfo } from '@/ui/wall/types';
import { useWall } from '@/ui/wall/use-wall';
import type { Insets, ViewerRoute } from '@/viewer/types';

/** From this width the wall's routes sit in a panel beside the model instead of under it. */
const WIDE = 900;
const PANEL_WIDTH = 380;
const EDGE = Spacing.three;
const MARGIN = Spacing.three - Spacing.one;
/** On a phone, the share of the screen the wall's routes take under the model. */
const SHEET_SHARE = 0.54;
/** The round buttons that float over the model. */
const FLOATING = 40;
const TITLE_HEIGHT = 56;
const BUTTON_HEIGHT = 36;

const NOT_LOADED: ModelStatus = { attempt: 0, percent: null, info: null, error: null };

/**
 * A wall's page, the same for every wall: its 3D model, which starts loading as
 * soon as the page opens, and its facts and routes, left to right. A wall with
 * no model yet has the offer to scan it where the model would be.
 *
 * On a wide screen the routes are a panel down the left of the model. On a
 * phone the model is the top of the screen and the routes are a sheet under it;
 * a button gives the model the whole screen, with the routes as cards along the
 * bottom. Picking a route, in the list or on the rock, lights its line and
 * opens its row.
 */
export function WallView({
  area,
  model,
  modelError,
  onRetryModel,
  selected,
  onSelect,
}: {
  area: Area;
  /** The wall's newest published model, or null if it has none. */
  model: PublishedModel | null;
  /** Why the model couldn't be looked up, when it couldn't. */
  modelError?: string | null;
  onRetryModel?: () => void;
  selected: Uuid | null;
  onSelect: (uuid: Uuid | null) => void;
}) {
  const theme = useTheme();
  const screen = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const page = usePageScroll();
  const wide = screen.width >= WIDE;
  const wall: WallInfo = { uuid: area.uuid, name: area.name };
  const { saved, routes, linesKnown, index, selectedRoute, facts, place, filterLabel, routesMessage, back } = useWall(
    area.uuid,
    model?.id,
    selected,
  );
  const [status, setStatus] = useState<ModelStatus>(NOT_LOADED);
  const [wholeWall, setWholeWall] = useState(0);
  const [reframe, setReframe] = useState(0);
  // On a phone: the model has the whole screen, and the routes are cards along the bottom.
  const [fullScreen, setFullScreen] = useState(false);
  const [details, setDetails] = useState<ShownRoute | null>(null);
  // Only the moderator gets Edit, which opens this version's editing page.
  const moderator = useProfile().profile?.is_moderator === true;
  const editor = useEditOpener();
  const edit = () => model && editor.open({ modelId: model.id, wall: area.name, version: model.version });
  const full = fullScreen && !wide && model != null;
  const sheetHeight = Math.round(screen.height * SHEET_SHARE);

  const lines: ViewerRoute[] = routes.flatMap((r) =>
    r.line
      ? [{ uuid: r.uuid, name: r.name, grade: r.grade, color: r.color, dimmed: r.dimmed, points: r.line.points, normals: r.line.normals }]
      : [],
  );

  /** Tapping the picked route again lets it go. */
  const toggle = (uuid: Uuid) => onSelect(uuid === selectedRoute?.uuid ? null : uuid);
  const showWholeWall = () => setWholeWall((n) => n + 1);
  // The model has a different share of the screen afterwards, so it's framed again for it.
  const setFull = (on: boolean) => {
    setFullScreen(on);
    setReframe((n) => n + 1);
  };
  function retry() {
    setStatus((s) => ({ ...NOT_LOADED, attempt: s.attempt + 1 }));
    saved.refetch();
  }

  // What stands where the model would be, for a wall that has none.
  const noModel = modelError ? (
    <LookupFailed detail={modelError} onRetry={onRetryModel} />
  ) : area.isBoulder ? (
    <NoBoulderModel />
  ) : (
    <ScanCard wallUuid={area.uuid} />
  );

  const list = (options: { top?: ReactNode; hero?: ReactNode; bottom: number; scroll?: ReturnType<typeof usePageScroll>; column?: boolean }) => (
    <RouteList
      routes={routes}
      selected={selectedRoute?.uuid ?? null}
      onPress={toggle}
      linesKnown={linesKnown}
      scroll={options.scroll}
      header={<WallHeader area={area} place={place} facts={facts} routes={routes} message={routesMessage} top={options.top} hero={options.hero} />}
      renderOpen={(route) => <RouteOpen wall={wall} route={route} onDetails={() => setDetails(route)} />}
      contentContainerStyle={[options.column ? contentWidth : null, { paddingBottom: options.bottom }]}
    />
  );
  const detailsSheet = details ? (
    <RouteDetailsSheet route={details} linesKnown={linesKnown} onClose={() => setDetails(null)} />
  ) : null;

  // A wall with no model on a phone is an ordinary page: there's no stage to keep in view.
  if (!model && !wide) {
    return (
      <View style={[styles.page, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: area.name }} />
        <TopBar title={area.name} scrollY={page.scrollY} onBack={back} />
        {list({ hero: noModel, bottom: safe.bottom + Spacing.five, scroll: page, column: true })}
        {detailsSheet}
      </View>
    );
  }

  const insets: Insets = wide
    ? { top: 0, right: 0, bottom: 0, left: PANEL_WIDTH + 2 * EDGE }
    : full
      ? {
          top: safe.top + MARGIN + TITLE_HEIGHT,
          right: 0,
          bottom: safe.bottom + MARGIN + stripHeight(index >= 0) + Spacing.two + BUTTON_HEIGHT,
          left: 0,
        }
      : // A little more than the sheet covers, so the labels at the routes' feet clear its edge.
        { top: safe.top + MARGIN + FLOATING, right: 0, bottom: sheetHeight + Spacing.four, left: 0 };

  const stage = model ? (
    <ModelLayer
      url={modelUrl(model.glbPath)}
      cache={{ key: model.glbPath, group: model.wallUuid }}
      lines={lines}
      highlighted={selectedRoute?.line ? selectedRoute.uuid : null}
      insets={insets}
      showWholeWall={wholeWall}
      reframe={reframe}
      status={status}
      onProgress={(percent) => setStatus((s) => (s.percent === percent ? s : { ...s, percent }))}
      onLoad={(info) => setStatus((s) => ({ ...s, info }))}
      onError={(error) => setStatus((s) => ({ ...s, error }))}
      onRetry={retry}
      onRouteTap={toggle}
      onEmptyTap={() => onSelect(null)}
    />
  ) : (
    // Where the model would be: the middle of what the panel leaves showing.
    <View style={[StyleSheet.absoluteFill, styles.empty, { backgroundColor: theme.background, paddingLeft: insets.left + EDGE }]}>
      <View style={styles.emptyCard}>{noModel}</View>
    </View>
  );

  return (
    <View style={[styles.page, { backgroundColor: model ? VIEWER_BACKGROUND : theme.background }]}>
      {/* No swipe back over a model: dragging to turn it kept starting iOS's back gesture. The Back button leaves. */}
      <Stack.Screen options={{ title: area.name, gestureEnabled: !model }} />
      {model ? <StatusBar style="light" /> : null}
      {stage}

      {wide ? (
        <>
          <View style={[styles.panel, { top: safe.top + EDGE, backgroundColor: theme.background, borderColor: theme.border }]}>
            {list({ top: <BackButton onPress={back} />, bottom: Spacing.four })}
          </View>
          {model ? (
            <View style={[styles.wideTools, { top: safe.top + EDGE }]}>
              <GlassButton icon="scan-outline" label="Whole wall" onPress={showWholeWall} />
              {moderator ? <GlassButton icon="create-outline" label="Edit" onPress={edit} /> : null}
            </View>
          ) : null}
        </>
      ) : full ? (
        <>
          <View style={[styles.titleBar, { top: safe.top + MARGIN, left: safe.left + MARGIN, right: safe.right + MARGIN }]}>
            <BackButton onPress={back} variant="glass" />
            <View style={styles.flex}>
              <Display numberOfLines={1} style={styles.titleName}>
                {area.name}
              </Display>
              {place ? (
                <AppText type="small" numberOfLines={1} style={styles.titlePlace}>
                  {place}
                </AppText>
              ) : null}
            </View>
            <IconButton icon="scan-outline" label="Show the whole wall" onPress={showWholeWall} variant="glass" />
            {moderator ? <IconButton icon="create-outline" label="Edit this wall" onPress={edit} variant="glass" /> : null}
            <IconButton icon="contract-outline" label="Show the routes under the model" onPress={() => setFull(false)} variant="glass" />
          </View>
          <View style={[styles.fullBottom, { bottom: safe.bottom + MARGIN }]}>
            <View style={[styles.buttonRow, { paddingLeft: safe.left + MARGIN, paddingRight: safe.right + MARGIN }]}>
              <GlassButton icon="list" label="All routes" onPress={() => setFull(false)} />
              <GlassButton icon="options-outline" label={filterLabel} onPress={openFilters} />
              {selectedRoute && !selectedRoute.line && linesKnown ? (
                <View style={styles.glassChip}>
                  <AppText type="small" numberOfLines={1} style={styles.onModel}>
                    {`${selectedRoute.name} isn't drawn yet`}
                  </AppText>
                </View>
              ) : null}
            </View>
            <RouteStrip wall={wall} routes={routes} index={index} linesKnown={linesKnown} onSelect={onSelect} onMore={setDetails} />
          </View>
        </>
      ) : (
        <>
          <View style={[styles.floating, { top: safe.top + MARGIN, left: safe.left + MARGIN, right: safe.right + MARGIN }]}>
            <BackButton onPress={back} variant="glass" />
            <View style={styles.floatingEnd}>
              <IconButton icon="scan-outline" label="Show the whole wall" onPress={showWholeWall} variant="glass" />
              {moderator ? <IconButton icon="create-outline" label="Edit this wall" onPress={edit} variant="glass" /> : null}
              <IconButton icon="expand-outline" label="Give the model the whole screen" onPress={() => setFull(true)} variant="glass" />
            </View>
          </View>
          <View style={[styles.sheet, { height: sheetHeight, backgroundColor: theme.background }]}>
            {list({ bottom: safe.bottom + Spacing.four })}
          </View>
        </>
      )}
      {detailsSheet}
      {editor.sheet}
    </View>
  );
}

/**
 * The top of the wall's list, the same wherever the list is: where the wall is,
 * its name, its facts and grades, and the filters. `top` goes above it all, and
 * `hero` after the facts, which is where a phone puts the offer to scan.
 */
function WallHeader({
  area,
  place,
  facts,
  routes,
  message,
  top,
  hero,
}: {
  area: Area;
  place: string | null;
  facts: string[];
  routes: ShownRoute[];
  /** Said in place of the routes, like there being none. */
  message: string | null;
  top?: ReactNode;
  hero?: ReactNode;
}) {
  const theme = useTheme();
  const filtered = hasFilters(useFilters());
  const hidden = routes.filter((r) => r.dimmed).length;
  const ordered = area.climbs.some((c) => c.leftRightIndex != null);
  const parent = area.path.at(-1);
  return (
    <View>
      <View style={styles.header}>
        {top}
        <View>
          {place && parent ? (
            // The way up to the area the wall is in. This page closes and that one opens in Explore,
            // or comes back into view if it's where the wall was opened from.
            <Pressable
              role="link"
              accessibilityLabel={`${place}: the area this wall is in`}
              onPress={() => router.dismissTo(areaHref(parent.uuid))}
              hitSlop={10}
              style={styles.placeLink}>
              {({ pressed }) => (
                <>
                  <AppText numberOfLines={1} style={[styles.place, { color: pressed ? theme.text : theme.textSecondary }]}>
                    {place}
                  </AppText>
                  <Ionicons name="chevron-forward" size={12} color={theme.textSecondary} />
                </>
              )}
            </Pressable>
          ) : null}
          <PageTitle>{area.name}</PageTitle>
        </View>
        <WallFacts facts={facts} routes={routes} />
        <GradeBar routes={routes} />
        {area.description ? <LongText text={area.description} lines={3} /> : null}
        {hero}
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

/** Boulders need walk-around models, which the scan flow can't make yet, so there's nothing to offer. */
function NoBoulderModel() {
  const theme = useTheme();
  return (
    <View style={[styles.note, { borderColor: theme.border }]}>
      <Display style={styles.noteTitle}>No 3D model yet</Display>
      <AppText color="textSecondary">Boulders can&apos;t be scanned in the app yet.</AppText>
    </View>
  );
}

/** The wall's page still works when its model can't be looked up, so this says so in the model's place. */
function LookupFailed({ detail, onRetry }: { detail: string; onRetry?: () => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.note, { borderColor: theme.border }]}>
      <Display style={styles.noteTitle}>Couldn&apos;t check for a 3D model</Display>
      <AppText color="textSecondary">{detail}</AppText>
      {onRetry ? <Button label="Try again" icon="refresh" onPress={onRetry} variant="secondary" size="small" style={styles.noteButton} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  flex: { flex: 1 },
  onModel: { color: OnModel.text },
  header: { paddingHorizontal: Spacing.three, paddingTop: Spacing.three, gap: Spacing.three - Spacing.one },
  placeLink: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, alignSelf: 'flex-start' },
  place: { fontSize: 14.5, lineHeight: 20, fontWeight: '600', flexShrink: 1 },
  filters: { marginTop: Spacing.three + Spacing.one },
  sectionHeader: { paddingHorizontal: Spacing.three, marginTop: Spacing.four, marginBottom: Spacing.one },
  message: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.three },
  empty: { alignItems: 'center', justifyContent: 'center', paddingRight: EDGE },
  emptyCard: { width: '100%', maxWidth: 440 },
  note: { gap: Spacing.one, padding: Spacing.three, borderRadius: 24, borderWidth: 2, borderStyle: 'dashed' },
  noteTitle: { fontSize: 19, lineHeight: 24, letterSpacing: -0.4 },
  noteButton: { alignSelf: 'flex-start', marginTop: Spacing.two },
  panel: {
    position: 'absolute',
    left: EDGE,
    bottom: EDGE,
    width: PANEL_WIDTH,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    boxShadow: '0 6px 28px rgba(0, 0, 0, 0.22)',
  },
  wideTools: { position: 'absolute', right: EDGE, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  floating: { position: 'absolute', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  floatingEnd: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    boxShadow: '0 -6px 28px rgba(0, 0, 0, 0.22)',
  },
  titleBar: {
    position: 'absolute',
    height: TITLE_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.two,
    borderRadius: TITLE_HEIGHT / 2,
    backgroundColor: OnModel.background,
  },
  titleName: { color: OnModel.text, fontSize: 19, lineHeight: 24, letterSpacing: -0.4 },
  titlePlace: { color: OnModel.muted },
  fullBottom: { position: 'absolute', left: 0, right: 0, gap: Spacing.two },
  buttonRow: { height: BUTTON_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  glassChip: {
    minHeight: BUTTON_HEIGHT - Spacing.two,
    justifyContent: 'center',
    paddingHorizontal: Spacing.two + Spacing.one,
    borderRadius: 14,
    backgroundColor: OnModel.background,
    flexShrink: 1,
  },
});
