import { router, usePreventRemove } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import type { ModelStatus, WallModel } from '@/core/database';
import type { DrawnLine } from '@/core/models';
import type { Uuid } from '@/core/types';
import { wallRoutes } from '@/core/walls';
import { useRouteLines } from '@/data/models';
import { useArea } from '@/data/queries';
import { useDeleteRouteLine, useModelFileUrl, useSaveRouteLine } from '@/data/review';
import { useTheme } from '@/hooks/use-theme';
import { BackButton, Loading, Message, PageTitle, SectionHeader } from '@/ui/components';
import { DecisionPanel } from '@/ui/review/decision-panel';
import { DrawPanel } from '@/ui/review/draw-panel';
import { modelSummary } from '@/ui/review/model-summary';
import { AppText } from '@/ui/text';
import { ModelLayer, type ModelStatus as LoadStatus, VIEWER_BACKGROUND } from '@/ui/wall/model-layer';
import { GlassButton, lineColor } from '@/ui/wall/parts';
import { RouteList } from '@/ui/wall/route-list';
import type { ShownRoute } from '@/ui/wall/types';
import type { Insets, SurfaceHit, ViewerRoute } from '@/viewer/types';

const STATUS: Record<ModelStatus, string> = {
  needs_review: 'Waiting for review',
  published: 'Published',
  rejected: 'Rejected',
};
/** From this width the routes sit beside the model. Narrower, the model is on top and the routes under it. */
const WIDE = 900;
const PANEL_WIDTH = 380;
/** The share of a narrow window's height the model takes. */
const MODEL_SHARE = 0.42;
const EDGE = Spacing.three - Spacing.one;
const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

type Line = Pick<DrawnLine, 'points' | 'normals'>;

/**
 * One model's review page: the model, and the wall's routes, left to right,
 * marking which are drawn on this version. Picking a route opens its drawing
 * controls under its row: clicks on the rock add points, kept here until saved
 * to route_lines.
 *
 * It's built for a laptop, with the routes down the left of the model. In a
 * narrow window the model goes on top and the routes under it, so the page
 * still works there.
 */
export function ReviewScreen({ model }: { model: WallModel }) {
  const theme = useTheme();
  const screen = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const wide = screen.width >= WIDE;
  const area = useArea(model.wall_uuid);
  const saved = useRouteLines(model.id);
  const file = useModelFileUrl(model);
  const saveLine = useSaveRouteLine(model.id);
  const deleteLine = useDeleteRouteLine(model.id);
  const [selected, setSelected] = useState<Uuid | null>(null);
  const [load, setLoad] = useState<LoadStatus>({ attempt: 0, percent: null, info: null, error: null });
  const [wholeWall, setWholeWall] = useState(0);
  // Lines changed since they were last saved, by route. An empty one was cleared.
  const [drafts, setDrafts] = useState<Record<Uuid, Line>>({});
  const [drawing, setDrawing] = useState(false);
  const [status, setStatus] = useState<{ text: string; error?: boolean } | null>(null);

  const name = area.data?.name ?? 'Wall';
  const linesKnown = saved.data !== undefined;
  const routes: ShownRoute[] = area.data
    ? wallRoutes(area.data.climbs, saved.data ?? []).map((r) => {
        const draft = drafts[r.uuid];
        const line = draft ? (draft.points.length ? draft : null) : r.line;
        return { ...r, line, color: lineColor(r.grade) };
      })
    : [];
  const lines: ViewerRoute[] = routes.flatMap((r) =>
    r.line
      ? [{ uuid: r.uuid, name: r.name, grade: r.grade, color: r.color, points: r.line.points, normals: r.line.normals }]
      : [],
  );
  const active = routes.find((r) => r.uuid === selected) ?? null;
  const activePoints = active?.line?.points.length ?? 0;
  const savedLine = saved.data?.find((l) => l.climbUuid === selected) ?? null;
  const unsaved = Object.keys(drafts).length > 0;

  function select(uuid: Uuid | null) {
    setSelected(uuid);
    setStatus(null);
    if (!uuid) setDrawing(false);
  }

  /**
   * Changes the selected route's line, starting from its latest draft, or its
   * saved line if it has none. Clicks can arrive faster than the screen renders,
   * so the change mustn't start from the line as last drawn.
   */
  function edit(change: (line: Line) => Line) {
    if (!active) return;
    const uuid = active.uuid;
    const base = savedLine ?? { points: [], normals: [] };
    setDrafts((d) => ({ ...d, [uuid]: change(d[uuid] ?? base) }));
    setStatus(null);
  }

  function addPoint(hit: SurfaceHit | null) {
    if (!drawing || !active) return;
    if (!hit) return setStatus({ text: 'That click missed the wall.' });
    edit((l) => ({ points: [...l.points, hit.point], normals: [...l.normals, hit.normal] }));
  }

  function undo() {
    if (activePoints) edit((l) => ({ points: l.points.slice(0, -1), normals: l.normals.slice(0, -1) }));
  }

  function clear() {
    if (activePoints && confirm(`Clear the line for ${active!.name}?`)) edit(() => ({ points: [], normals: [] }));
  }

  /** Forgets the route's draft once the server has the same line. */
  function settled(uuid: Uuid, text: string) {
    setDrafts(({ [uuid]: _, ...rest }) => rest);
    setStatus({ text });
  }

  function save() {
    if (!active?.line) return;
    const route = active;
    setDrawing(false);
    saveLine.mutate(
      { climbUuid: route.uuid, name: route.name, grade: route.grade?.text ?? null, ...route.line! },
      {
        onSuccess: () => settled(route.uuid, `Saved ${new Date().toLocaleTimeString()}`),
        onError: (e) => setStatus({ text: e.message, error: true }),
      },
    );
  }

  function remove() {
    if (!active || !confirm(`Delete the saved line for ${active.name}?`)) return;
    const uuid = active.uuid;
    setDrawing(false);
    deleteLine.mutate(uuid, {
      onSuccess: () => settled(uuid, 'Line deleted'),
      onError: (e) => setStatus({ text: e.message, error: true }),
    });
  }

  // Leaving with unsaved lines asks first: the back button, and on web reloading or closing the tab too.
  usePreventRemove(unsaved, ({ repeat }) => {
    if (!confirm('Leave without saving? Your unsaved lines will be lost.')) return;
    setDrafts({});
    repeat();
  });

  // Keyboard shortcuts while drawing. Web only.
  const keyDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === 'Escape' && drawing) setDrawing(false);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && drawing) {
      e.preventDefault();
      undo();
    }
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKeyDown = (e: KeyboardEvent) => keyDown(e);
    addEventListener('keydown', onKeyDown);
    return () => removeEventListener('keydown', onKeyDown);
  }, []);

  const routesMessage = area.isPending
    ? 'Loading routes…'
    : area.error
      ? `Couldn't load the routes: ${area.error.message}`
      : routes.length === 0
        ? 'OpenBeta lists no routes on this wall.'
        : selected
          ? null
          : 'Pick a route to draw or check its line.';
  const toggle = (uuid: Uuid) => select(selected === uuid ? null : uuid);
  // To the queue, which is where this page is opened from. Opened from a link, the queue is still the way up.
  const back = () => (router.canGoBack() ? router.back() : router.replace('/moderate'));

  let viewer;
  if (file.isPending) viewer = <Loading />;
  else if (file.error) viewer = <Message title="Couldn't open the model file" detail={file.error.message} />;
  else if (!file.data) viewer = <Message title="No model file" detail="A rejected model's file is removed." />;
  else {
    viewer = (
      <>
        <ModelLayer
          url={file.data}
          lines={lines}
          highlighted={selected && lines.some((l) => l.uuid === selected) ? selected : null}
          flyToHighlight={!drawing}
          dimOthers={false}
          showPoints
          insets={NO_INSETS}
          showWholeWall={wholeWall}
          status={load}
          onProgress={(percent) => setLoad((s) => (s.percent === percent ? s : { ...s, percent }))}
          onLoad={(info) => setLoad((s) => ({ ...s, info }))}
          onError={(error) => setLoad((s) => ({ ...s, error }))}
          onRetry={() => {
            // The signed link may have run out, so get a new one too.
            file.refetch();
            setLoad((s) => ({ attempt: s.attempt + 1, percent: null, info: null, error: null }));
          }}
          // While drawing, a click adds a point instead of picking a route.
          onRouteTap={(uuid) => !drawing && toggle(uuid)}
          onEmptyTap={() => !drawing && select(null)}
          onSurfaceTap={addPoint}
        />
        <View style={styles.tools}>
          <GlassButton icon="scan-outline" label="Whole wall" onPress={() => setWholeWall((n) => n + 1)} />
        </View>
      </>
    );
  }

  const header = (
    <View>
      <View style={styles.header}>
        {wide ? <BackButton onPress={back} /> : null}
        <View>
          <AppText color="textSecondary" style={styles.kicker}>{`Review · ${STATUS[model.status]}`}</AppText>
          <PageTitle>{name}</PageTitle>
        </View>
        <AppText color="textSecondary">{modelSummary(model)}</AppText>
        {model.review_note ? <AppText color="textSecondary">{model.review_note}</AppText> : null}
        {model.status === 'needs_review' ? (
          <DecisionPanel
            model={model}
            name={name}
            drawn={saved.data?.length ?? 0}
            total={routes.length}
            unsaved={unsaved}
            ready={area.data != null && linesKnown}
          />
        ) : null}
      </View>
      <SectionHeader title="Routes" detail={routes.length ? 'Left to right' : undefined} style={styles.sectionHeader} />
      {routesMessage ? (
        <AppText type="small" color="textSecondary" style={styles.message}>
          {routesMessage}
        </AppText>
      ) : null}
    </View>
  );

  const panel = (
    <View style={[wide ? styles.panelWide : styles.panelNarrow, { paddingTop: wide ? safe.top : 0, backgroundColor: theme.background, borderColor: theme.border }]}>
      <RouteList
        routes={routes}
        selected={selected}
        onPress={toggle}
        linesKnown={linesKnown}
        header={header}
        renderOpen={(route) => (
          <DrawPanel
            points={route.line?.points.length ?? 0}
            drawing={drawing}
            unsaved={route.uuid in drafts}
            savedLine={savedLine != null}
            status={status}
            busy={saveLine.isPending || deleteLine.isPending}
            onDraw={setDrawing}
            onUndo={undo}
            onClear={clear}
            onSave={save}
            onDelete={remove}
          />
        )}
        contentContainerStyle={{ paddingBottom: safe.bottom + Spacing.four }}
      />
    </View>
  );

  const stage = (
    <View style={[styles.model, wide ? styles.flex : { height: safe.top + Math.round(screen.height * MODEL_SHARE) }]}>
      {viewer}
      {wide ? null : (
        <View style={[styles.back, { top: safe.top + EDGE }]}>
          <BackButton onPress={back} variant="glass" />
        </View>
      )}
    </View>
  );

  return (
    <View style={[styles.flex, wide && styles.row, { backgroundColor: theme.background }]}>
      {wide ? panel : stage}
      {wide ? stage : panel}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row' },
  panelWide: { width: PANEL_WIDTH, borderRightWidth: StyleSheet.hairlineWidth },
  panelNarrow: { flex: 1 },
  header: { paddingHorizontal: Spacing.three, paddingTop: Spacing.three, gap: Spacing.three - Spacing.one },
  kicker: { fontSize: 14.5, lineHeight: 20, fontWeight: '600' },
  sectionHeader: { paddingHorizontal: Spacing.three, marginTop: Spacing.four, marginBottom: Spacing.one },
  message: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  model: { backgroundColor: VIEWER_BACKGROUND },
  tools: { position: 'absolute', top: EDGE, right: EDGE },
  back: { position: 'absolute', left: EDGE },
});
