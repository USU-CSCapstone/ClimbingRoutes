import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, router, Stack, usePreventRemove } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import type { WallModel } from '@/core/database';
import type { DrawnLine } from '@/core/models';
import type { Uuid } from '@/core/types';
import { wallRoutes } from '@/core/walls';
import { useRouteLines } from '@/data/models';
import { useArea } from '@/data/queries';
import {
  useDeleteRouteLine,
  useModelFileUrl,
  useNextModelVersion,
  useSaveCleanedModel,
  useSaveRouteLine,
  useVersionBlock,
} from '@/data/review';
import { useTheme } from '@/hooks/use-theme';
import { Loading, Message, PageTitle, SectionHeader } from '@/ui/components';
import { CleanUpPanel } from '@/ui/review/clean-up-panel';
import { DecisionPanel } from '@/ui/review/decision-panel';
import { DrawPanel } from '@/ui/review/draw-panel';
import { modelSummary } from '@/ui/review/model-summary';
import { MODEL_STATUS, ReviewBar } from '@/ui/review/review-bar';
import { WallDetailsEditor } from '@/ui/review/wall-details-editor';
import { AppText } from '@/ui/text';
import { ModelLayer, type ModelStatus as LoadStatus, VIEWER_BACKGROUND } from '@/ui/wall/model-layer';
import { GlassButton, lineColor, OnModel } from '@/ui/wall/parts';
import { RouteList } from '@/ui/wall/route-list';
import type { ShownRoute } from '@/ui/wall/types';
import type { CleanUpInfo, CleanUpState, CleanUpSummary, CropDrag, CropSide, Insets, SurfaceHit, ViewerRoute } from '@/viewer/types';

/** From this width the routes sit beside the model. Narrower, the model is on top and the routes under it. */
const WIDE = 900;
const PANEL_WIDTH = 360;
/** The share of a narrow window's height the model takes. */
const MODEL_SHARE = 0.42;
const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

type Line = Pick<DrawnLine, 'points' | 'normals'>;

const NOTHING_MARKED: CleanUpState = { marked: [], crop: null };

function sameLine(a: Line, b: Line): boolean {
  return JSON.stringify(a.points) === JSON.stringify(b.points) && JSON.stringify(a.normals) === JSON.stringify(b.normals);
}

/** A clean-up in progress: what is marked now, and the states before it, for Undo. */
interface CleanUpDraft {
  state: CleanUpState;
  /** `kind` is the change that replaced the state, so one slider's drag is a single step. */
  history: { state: CleanUpState; kind: string }[];
}

/**
 * One model's review page: the model beside the wall's routes, left to right,
 * marking which are drawn on this version. Pick a route to draw its line:
 * clicks on the rock add points, kept here until saved to route_lines. The
 * drawing tools float over the model.
 *
 * It's built for a laptop, with the routes down the left of the model. In a
 * narrow window the model goes on top and the routes under it, so the page
 * still works there.
 */
export function ReviewScreen({ model }: { model: WallModel }) {
  const theme = useTheme();
  const screen = useWindowDimensions();
  const wide = screen.width >= WIDE;
  const area = useArea(model.wall_uuid);
  const saved = useRouteLines(model.id);
  const file = useModelFileUrl(model);
  const saveLine = useSaveRouteLine(model.id);
  const deleteLine = useDeleteRouteLine(model.id);
  const [selected, setSelected] = useState<Uuid | null>(null);
  const [load, setLoad] = useState<LoadStatus>({ attempt: 0, percent: null, info: null, error: null });
  const [wholeWall, setWholeWall] = useState(0);
  // Lines changed since they were last saved, by route. An empty one was cleared. A route whose
  // line is back to what's saved has none, so it doesn't count as unsaved.
  const [drafts, setDrafts] = useState<Record<Uuid, Line>>({});
  const [drawing, setDrawing] = useState(false);
  // The model area's width, which the drawing pill fits itself to.
  const [modelWidth, setModelWidth] = useState(0);
  const [status, setStatus] = useState<{ text: string; error?: boolean } | null>(null);
  // Cleaning up the model. Null while the page is in its normal state.
  const [cleanUp, setCleanUp] = useState<CleanUpDraft | null>(null);
  const [cleanInfo, setCleanInfo] = useState<CleanUpInfo | null>(null);
  const [cleanSummary, setCleanSummary] = useState<CleanUpSummary | null>(null);
  // The crop box side whose ball is held in the viewer, so its slider lights up.
  const [cropSide, setCropSide] = useState<CropSide | null>(null);
  const saveCleaned = useSaveCleanedModel(model);
  const nextVersion = useNextModelVersion(model.wall_uuid, cleanUp != null);
  const cleanBlock = useVersionBlock(model, 'clean-up', cleanUp != null && model.status === 'published');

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
   * so the change mustn't start from the line as last drawn. A change that ends
   * where the saved line is, like clearing a route with none saved, drops the draft.
   */
  function edit(change: (line: Line) => Line) {
    if (!active) return;
    const uuid = active.uuid;
    const base = savedLine ?? { points: [], normals: [] };
    setDrafts(({ [uuid]: draft, ...rest }) => {
      const line = change(draft ?? base);
      return sameLine(line, base) ? rest : { ...rest, [uuid]: line };
    });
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

  // Clean-up

  const cleanLocked = saveCleaned.isPending || saveCleaned.isSuccess;
  const cleanDirty = cleanUp != null && cleanUp.history.length > 0 && !saveCleaned.isSuccess;
  // The viewer answers a moment after each change, so an answer only counts for the state it was worked out for.
  const summary =
    cleanUp && cleanSummary && JSON.stringify(cleanSummary.state) === JSON.stringify(cleanUp.state) ? cleanSummary : null;

  function openCleanUp() {
    if (unsaved) return alert('Save or clear your unsaved lines first. Only saved lines are copied to the cleaned model.');
    select(null);
    setCleanInfo(null);
    setCleanSummary(null);
    setCropSide(null);
    saveCleaned.reset();
    setCleanUp({ state: NOTHING_MARKED, history: [] });
  }

  function closeCleanUp() {
    if (cleanDirty && !confirm('Stop cleaning up? What you marked will be lost.')) return;
    setCleanUp(null);
  }

  function changeCleanUp(change: (state: CleanUpState) => CleanUpState, kind: string) {
    if (cleanLocked) return;
    setCleanUp((draft) => {
      if (!draft) return draft;
      // A drag sends many changes of one kind. Only the state before the first is kept for Undo.
      const again = kind.startsWith('crop-') && draft.history.at(-1)?.kind === kind;
      return { state: change(draft.state), history: again ? draft.history : [...draft.history, { state: draft.state, kind }] };
    });
  }

  function undoCleanUp() {
    if (cleanLocked) return;
    setCleanUp((draft) => {
      const last = draft?.history.at(-1);
      return draft && last ? { state: last.state, history: draft.history.slice(0, -1) } : draft;
    });
  }

  /** A crop box side dragged by its ball in the viewer. Each drag is one Undo step. */
  function dragCrop({ side, trim, drag, phase }: CropDrag) {
    setCropSide(phase === 'end' ? null : side);
    if (phase === 'start' || cleanUp?.state.crop?.[side] === trim) return;
    changeCleanUp((state) => (state.crop ? { ...state, crop: { ...state.crop, [side]: trim } } : state), `crop-${side}-ball-${drag}`);
  }

  function togglePiece(piece: number) {
    changeCleanUp(
      (state) => ({
        ...state,
        marked: state.marked.includes(piece) ? state.marked.filter((p) => p !== piece) : [...state.marked, piece],
      }),
      'piece',
    );
  }

  function saveCleanUp() {
    if (!summary || !summary.removed || !file.data) return;
    saveCleaned.mutate({ edit: summary.edit, removed: summary.removed });
  }

  // Leaving with unsaved lines or clean-up marks asks first: the back button, and on web reloading or closing the tab too.
  usePreventRemove(unsaved || cleanDirty, ({ repeat }) => {
    const lost = cleanDirty ? 'What you marked for clean-up will be lost.' : 'Your unsaved lines will be lost.';
    if (!confirm(`Leave without saving? ${lost}`)) return;
    setDrafts({});
    setCleanUp(null);
    repeat();
  });

  // A saved clean-up has taken this model's place, so the page moves to it. Replaced rather than
  // pushed, so Back doesn't come here. This runs after the guard above has seen the save.
  const cleaned = saveCleaned.data;
  useEffect(() => {
    if (!cleaned) return;
    if (cleaned.oldKept) alert(`Saved as v${cleaned.model.version}, but v${model.version} couldn't be removed, so both are listed on Profile.`);
    router.replace(`/moderate/${cleaned.model.id}` as Href);
  }, [cleaned, model.version]);

  // Keyboard shortcuts while drawing. Web only.
  const keyDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === 'Escape' && drawing) setDrawing(false);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && (drawing || cleanUp)) {
      e.preventDefault();
      if (cleanUp) undoCleanUp();
      else undo();
    }
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKeyDown = (e: KeyboardEvent) => keyDown(e);
    addEventListener('keydown', onKeyDown);
    return () => removeEventListener('keydown', onKeyDown);
  }, []);

  const routesMessage = area.isPending ? 'Loading routes…' : routes.length === 0 ? 'OpenBeta lists no routes on this wall.' : null;
  const toggle = (uuid: Uuid) => select(selected === uuid ? null : uuid);

  let viewer;
  if (file.isPending) viewer = <Loading />;
  else if (file.error) {
    viewer = <Message title="Couldn't open the model file" detail={file.error.message} onRetry={() => file.refetch()} retrying={file.isFetching} />;
  } else if (!file.data) viewer = <Message title="No model file" detail="A rejected model's file is removed." />;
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
          // While drawing, a click adds a point instead of picking a route. While cleaning up, routes aren't picked at all.
          onRouteTap={(uuid) => !drawing && !cleanUp && toggle(uuid)}
          onEmptyTap={() => !drawing && select(null)}
          onSurfaceTap={addPoint}
          cleanUp={cleanUp?.state}
          onCleanUpReady={setCleanInfo}
          onPieceTap={togglePiece}
          onCleanUpChange={setCleanSummary}
          onCropDrag={dragCrop}
        />
        <View style={styles.tools}>
          <GlassButton
            icon="cut-outline"
            label="Clean up"
            active={cleanUp != null}
            onPress={() => (cleanUp ? closeCleanUp() : openCleanUp())}
          />
          <GlassButton icon="scan-outline" label="Whole wall" onPress={() => setWholeWall((n) => n + 1)} />
        </View>
        {cleanUp && cleanInfo && !cleanInfo.error ? (
          <View style={styles.hint}>
            <Ionicons name="hand-left-outline" size={16} color={OnModel.text} />
            <AppText type="small" style={styles.hintText}>
              {cleanUp.state.crop ? 'Drag a ball to move that side' : 'Click a piece to mark or unmark it'}
            </AppText>
          </View>
        ) : null}
        {active && !cleanUp ? (
          <DrawPanel
            route={active}
            points={activePoints}
            drawing={drawing}
            unsaved={active.uuid in drafts}
            savedLine={savedLine != null}
            status={status}
            busy={saveLine.isPending || deleteLine.isPending}
            width={modelWidth}
            onDraw={setDrawing}
            onUndo={undo}
            onClear={clear}
            onSave={save}
            onDelete={remove}
            onClose={() => select(null)}
          />
        ) : null}
      </>
    );
  }

  return (
    <>
      {/* The browser tab keeps the title. The page's own bar replaces the header, which ran into the white panel. */}
      <Stack.Screen options={{ title: `Review · ${name} v${model.version}`, headerShown: false }} />
      <ReviewBar title={`${name} v${model.version}`} status={model.status} />
      {/* In a narrow window the model, which comes second, goes on top. */}
      <View style={[styles.flex, wide ? styles.row : styles.stacked]}>
        <View style={[wide ? styles.panelWide : styles.panelNarrow, { backgroundColor: theme.background, borderRightColor: theme.border }]}>
          {cleanUp ? (
            <CleanUpPanel
              name={name}
              version={model.version}
              published={model.status === 'published'}
              nextVersion={cleaned?.model.version ?? nextVersion.data ?? null}
              // Undefined while it's being checked, which holds Save back too.
              blocked={model.status === 'published' ? cleanBlock.data : null}
              info={cleanInfo}
              state={cleanUp.state}
              activeSide={cropSide}
              summary={summary}
              crossed={(summary?.crossed ?? []).map((uuid) => routes.find((r) => r.uuid === uuid)?.name ?? 'A route')}
              canUndo={cleanUp.history.length > 0}
              saving={saveCleaned.isPending}
              error={saveCleaned.error?.message ?? nextVersion.error?.message ?? cleanBlock.error?.message ?? null}
              savedVersion={cleaned?.model.version ?? null}
              onChange={(next, kind) => changeCleanUp(() => next, kind)}
              onUndo={undoCleanUp}
              onReset={() => changeCleanUp(() => NOTHING_MARKED, 'reset')}
              onCancel={closeCleanUp}
              onSave={saveCleanUp}
            />
          ) : (
            <>
              <View style={styles.list}>
                <RouteList
                  routes={routes}
                  selected={selected}
                  onPress={toggle}
                  linesKnown={linesKnown}
                  header={
                    <View style={styles.header}>
                      <PageTitle>{name}</PageTitle>
                      <AppText color="textSecondary">{modelSummary(model)}</AppText>
                      <AppText style={styles.status}>{MODEL_STATUS[model.status].label}</AppText>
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
                      {/* The text belongs to the wall, not this version. A rejected version is a dead end, so it isn't offered there. */}
                      {model.status !== 'rejected' ? <WallDetailsEditor wallUuid={model.wall_uuid} /> : null}
                      <SectionHeader title="Routes" detail={routes.length ? 'Left to right' : undefined} style={styles.label} />
                      {area.error && !area.data ? (
                        <Message title="Couldn't load the routes" detail={area.error.message} onRetry={() => area.refetch()} retrying={area.isFetching} />
                      ) : routesMessage ? (
                        <AppText type="small" color="textSecondary">
                          {routesMessage}
                        </AppText>
                      ) : null}
                      {saved.error && !linesKnown ? (
                        <Message title="Couldn't load the route lines" detail={saved.error.message} onRetry={() => saved.refetch()} retrying={saved.isFetching} />
                      ) : null}
                    </View>
                  }
                />
              </View>
              {/* The drawing tools float over the model, so a picked route leaves the list the whole height. */}
              {active ? null : (
                <AppText type="small" color="textSecondary" style={styles.pick}>
                  Pick a route to draw or check its line.
                </AppText>
              )}
            </>
          )}
        </View>
        <View
          style={[styles.model, wide ? styles.flex : { height: Math.round(screen.height * MODEL_SHARE) }]}
          onLayout={(e) => setModelWidth(e.nativeEvent.layout.width)}>
          {viewer}
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row' },
  stacked: { flexDirection: 'column-reverse' },
  panelWide: { width: PANEL_WIDTH, borderRightWidth: StyleSheet.hairlineWidth },
  panelNarrow: { flex: 1 },
  list: { flex: 1 },
  pick: { padding: Spacing.three },
  header: { padding: Spacing.three, gap: Spacing.two },
  status: { fontWeight: '700' },
  label: { marginTop: Spacing.two },
  model: { backgroundColor: VIEWER_BACKGROUND },
  tools: { position: 'absolute', top: Spacing.three, right: Spacing.three, flexDirection: 'row', gap: Spacing.two },
  // A glass pill like the buttons above, but only words: it takes no clicks, so the model under it still does.
  hint: {
    position: 'absolute',
    bottom: Spacing.three,
    left: Spacing.three,
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + Spacing.half,
    paddingHorizontal: Spacing.three - Spacing.one,
    borderRadius: 18,
    backgroundColor: OnModel.background,
    pointerEvents: 'none',
  },
  hintText: { color: OnModel.text, fontWeight: '600' },
});
