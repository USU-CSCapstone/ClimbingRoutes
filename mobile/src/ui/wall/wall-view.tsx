import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SerifFont, Spacing } from '@/constants/theme';
import { modelUrl, type PublishedModel } from '@/core/models';
import type { Uuid } from '@/core/types';
import { useProfile } from '@/data/auth';
import { useTheme } from '@/hooks/use-theme';
import { FilterBar, openFilters } from '@/ui/filters';
import { useEditOpener } from '@/ui/review/edit-on-laptop';
import { AppText } from '@/ui/text';
import { ModelLayer, type ModelStatus, VIEWER_BACKGROUND } from '@/ui/wall/model-layer';
import {
  FactChips,
  GlassButton,
  GradeSpread,
  OnModel,
  RoundButton,
  RouteList,
} from '@/ui/wall/parts';
import { CARD_HEIGHT, RouteCard } from '@/ui/wall/route-card';
import { RouteDetailsSheet } from '@/ui/wall/route-details';
import { RouteStrip, stripHeight } from '@/ui/wall/route-strip';
import { RoutesSheet } from '@/ui/wall/routes-sheet';
import type { ShownRoute, WallInfo } from '@/ui/wall/types';
import { useWall } from '@/ui/wall/use-wall';
import type { Insets, ViewerRoute } from '@/viewer/types';

/** From this width the routes sit in a panel beside the model instead of along the bottom. */
const WIDE = 900;
const MARGIN = Spacing.three - Spacing.one;
const TITLE_HEIGHT = 56;
const BUTTON_HEIGHT = 36;
const PANEL_WIDTH = 360;
const EDGE = Spacing.three;

/**
 * A wall's 3D model filling the screen, with its routes drawn on the rock in
 * their difficulty's color. On a phone the routes run along the bottom as
 * pills, then as swipeable cards once one is picked; wider screens list them
 * in a panel beside the model. Walls with no model get `WallListView` instead.
 */
export function WallView({
  wall,
  model,
  selected,
  onSelect,
}: {
  wall: WallInfo;
  model: PublishedModel;
  selected: Uuid | null;
  onSelect: (uuid: Uuid | null) => void;
}) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const wide = width >= WIDE;
  const { saved, routes, linesKnown, index, selectedRoute, facts, place, filterLabel, routesMessage, back } =
    useWall(wall.uuid, model.id, selected);
  const [status, setStatus] = useState<ModelStatus>({ attempt: 0, percent: null, info: null, error: null });
  const [wholeWall, setWholeWall] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [details, setDetails] = useState<ShownRoute | null>(null);
  // Only the moderator gets Edit, which opens this version's editing page.
  const moderator = useProfile().profile?.is_moderator === true;
  const editor = useEditOpener();
  const edit = () => editor.open({ modelId: model.id, wall: wall.name, version: model.version });

  const lines: ViewerRoute[] = routes.flatMap((r) =>
    r.line
      ? [
          {
            uuid: r.uuid,
            name: r.name,
            grade: r.grade,
            color: r.color,
            dimmed: r.dimmed,
            points: r.line.points,
            normals: r.line.normals,
          },
        ]
      : [],
  );
  const notice = selectedRoute && !selectedRoute.line && linesKnown ? `${selectedRoute.name} isn't drawn yet` : null;

  const insets: Insets = wide
    ? { top: 0, right: 0, bottom: selectedRoute ? CARD_HEIGHT + 2 * EDGE : 0, left: PANEL_WIDTH + 2 * EDGE }
    : {
        top: safe.top + MARGIN + TITLE_HEIGHT,
        right: 0,
        bottom: safe.bottom + MARGIN + stripHeight(index >= 0) + Spacing.two + BUTTON_HEIGHT,
        left: 0,
      };

  /** Tapping the selected route again clears the selection. */
  function toggle(uuid: Uuid) {
    onSelect(uuid === selectedRoute?.uuid ? null : uuid);
  }

  function retry() {
    setStatus((s) => ({ attempt: s.attempt + 1, percent: null, info: null, error: null }));
    saved.refetch();
  }

  const noticeChip = notice ? (
    <View style={styles.glassChip}>
      <AppText type="small" numberOfLines={1} style={styles.onModel}>
        {notice}
      </AppText>
    </View>
  ) : null;
  const showWholeWall = () => setWholeWall((n) => n + 1);

  return (
    <View style={styles.page}>
      {/* No swipe back: dragging to turn the model kept starting iOS's back gesture. The Back button leaves. */}
      <Stack.Screen options={{ title: wall.name, gestureEnabled: false }} />
      <StatusBar style="light" />
      <ModelLayer
        url={modelUrl(model.glbPath)}
        cache={{ key: model.glbPath, group: model.wallUuid }}
        lines={lines}
        highlighted={selectedRoute?.line ? selectedRoute.uuid : null}
        insets={insets}
        showWholeWall={wholeWall}
        status={status}
        onProgress={(percent) => setStatus((s) => (s.percent === percent ? s : { ...s, percent }))}
        onLoad={(info) => setStatus((s) => ({ ...s, info }))}
        onError={(error) => setStatus((s) => ({ ...s, error }))}
        onRetry={retry}
        onRouteTap={toggle}
        onEmptyTap={() => onSelect(null)}
      />

      {wide ? (
        <>
          <View style={[styles.panel, { backgroundColor: theme.background }]}>
            <RouteList
              routes={routes}
              selected={selectedRoute?.uuid ?? null}
              onPress={toggle}
              linesKnown={linesKnown}
              header={
                <View style={styles.panelHeader}>
                  <View style={styles.panelBack}>
                    <RoundButton icon="chevron-back" label="Back" onPress={back} size={34} />
                    <AppText type="small" color="textSecondary" numberOfLines={1} style={styles.flex}>
                      {place ?? ''}
                    </AppText>
                  </View>
                  <AppText style={[styles.panelTitle, { fontFamily: SerifFont }]}>{wall.name}</AppText>
                  <FactChips facts={facts} routes={routes} />
                  <GradeSpread routes={routes} />
                  <FilterBar style={styles.panelFilters} />
                  <AppText type="label" color="textSecondary" style={styles.listLabel}>
                    {routesMessage ?? 'Routes, left to right'}
                  </AppText>
                </View>
              }
              contentContainerStyle={styles.panelList}
            />
          </View>
          <View style={styles.wideTools}>
            <GlassButton icon="options-outline" label={filterLabel} onPress={openFilters} />
            <GlassButton icon="scan-outline" label="Whole wall" onPress={showWholeWall} />
            {moderator ? <GlassButton icon="create-outline" label="Edit" onPress={edit} /> : null}
          </View>
          {noticeChip ? (
            <View style={[styles.wideNotice, { bottom: EDGE + (selectedRoute ? CARD_HEIGHT + MARGIN : 0) }]}>
              {noticeChip}
            </View>
          ) : null}
          {selectedRoute ? (
            <RouteCard
              wall={wall}
              route={selectedRoute}
              index={index}
              total={routes.length}
              linesKnown={linesKnown}
              onPrevious={() => onSelect(routes[index - 1]?.uuid ?? selectedRoute.uuid)}
              onNext={() => onSelect(routes[index + 1]?.uuid ?? selectedRoute.uuid)}
              onClose={() => onSelect(null)}
              onMore={() => setDetails(selectedRoute)}
              style={styles.wideCard}
            />
          ) : null}
        </>
      ) : (
        <>
          <View
            style={[
              styles.titleBar,
              { top: safe.top + MARGIN, left: safe.left + MARGIN, right: safe.right + MARGIN },
            ]}>
            <RoundButton icon="chevron-back" label="Back" onPress={back} onModel />
            <View style={styles.flex}>
              <AppText numberOfLines={1} style={[styles.titleName, { fontFamily: SerifFont }]}>
                {wall.name}
              </AppText>
              {place ? (
                <AppText type="small" numberOfLines={1} style={styles.titlePlace}>
                  {place}
                </AppText>
              ) : null}
            </View>
            <RoundButton icon="scan-outline" label="Show the whole wall" onPress={showWholeWall} onModel />
            {moderator ? <RoundButton icon="create-outline" label="Edit this wall" onPress={edit} onModel /> : null}
          </View>
          <View style={[styles.phoneBottom, { bottom: safe.bottom + MARGIN }]}>
            <View style={[styles.buttonRow, { paddingLeft: safe.left + MARGIN, paddingRight: safe.right + MARGIN }]}>
              {routesMessage ? (
                <View style={styles.glassChip}>
                  <AppText type="small" numberOfLines={1} style={styles.onModel}>
                    {routesMessage}
                  </AppText>
                </View>
              ) : (
                <>
                  <GlassButton icon="list" label="All routes" onPress={() => setSheetOpen(true)} />
                  <GlassButton icon="options-outline" label={filterLabel} onPress={openFilters} />
                </>
              )}
              {noticeChip}
            </View>
            <RouteStrip wall={wall} routes={routes} index={index} linesKnown={linesKnown} onSelect={onSelect} onMore={setDetails} />
          </View>
          {sheetOpen ? (
            <RoutesSheet
              wall={wall}
              place={place}
              facts={facts}
              routes={routes}
              selected={selectedRoute?.uuid ?? null}
              linesKnown={linesKnown}
              onSelect={onSelect}
              onClose={() => setSheetOpen(false)}
            />
          ) : null}
        </>
      )}
      {details ? (
        <RouteDetailsSheet route={details} linesKnown={linesKnown} onClose={() => setDetails(null)} />
      ) : null}
      {editor.sheet}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: VIEWER_BACKGROUND },
  flex: { flex: 1 },
  onModel: { color: OnModel.text },
  glassChip: {
    minHeight: BUTTON_HEIGHT - Spacing.two,
    justifyContent: 'center',
    paddingHorizontal: Spacing.two + Spacing.one,
    borderRadius: 14,
    backgroundColor: OnModel.background,
    flexShrink: 1,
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
  titleName: { color: OnModel.text, fontSize: 20, lineHeight: 24 },
  titlePlace: { color: OnModel.muted },
  phoneBottom: { position: 'absolute', left: 0, right: 0, gap: Spacing.two },
  buttonRow: { height: BUTTON_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  panel: {
    position: 'absolute',
    top: EDGE,
    left: EDGE,
    bottom: EDGE,
    width: PANEL_WIDTH,
    borderRadius: 20,
    overflow: 'hidden',
    boxShadow: '0 6px 24px rgba(0, 0, 0, 0.3)',
  },
  panelHeader: { padding: Spacing.three, gap: Spacing.three },
  panelBack: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  panelTitle: { fontSize: 32, lineHeight: 38, marginTop: -Spacing.two },
  panelList: { paddingBottom: Spacing.four },
  // The chips scroll edge to edge, past the header's padding.
  panelFilters: { marginHorizontal: -Spacing.three },
  listLabel: { marginTop: Spacing.one },
  wideTools: { position: 'absolute', top: EDGE, right: EDGE, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  wideNotice: { position: 'absolute', right: EDGE, maxWidth: PANEL_WIDTH },
  wideCard: { position: 'absolute', right: EDGE, bottom: EDGE, width: PANEL_WIDTH },
});
