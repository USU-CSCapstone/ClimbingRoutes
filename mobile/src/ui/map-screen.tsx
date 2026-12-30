import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { type ComponentProps, lazy, Suspense, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Guide, Spacing, TapTarget } from '@/constants/theme';
import { type MapView, splitZoom } from '@/core/map';
import { bounds, inView } from '@/core/map-place';
import type { MapArea, MapNode } from '@/core/types';
import { useArea, useChildStats, useMapArea, useMapDots } from '@/data/queries';
import { useGuideLayout } from '@/hooks/use-guide-layout';
import { useTheme } from '@/hooks/use-theme';
import { count, Loading, Message } from '@/ui/components';
import { Directions } from '@/ui/directions';
import { DOM_WEBVIEW } from '@/ui/dom';
import { FilterButton } from '@/ui/filters';
import { SectionLink } from '@/ui/guide/controls';
import { GradeChoices } from '@/ui/guide/grades';
import { CANYON } from '@/ui/guide/media';
import { gradeRange, GuidePlace } from '@/ui/guide/place';
import { tap } from '@/ui/haptics';
import { FEATURED_WALL } from '@/ui/home/featured-wall';
import { Headline } from '@/ui/kit';
import { PanelFrame, SlideIn, WallPanel } from '@/ui/map-panels';
import { MotionPressable } from '@/ui/motion';
import { EXPLORE, MapSheetVisibility, useHrefs } from '@/ui/nav';
import { AppText } from '@/ui/text';
import type { MapStart, WallMapRef } from '@/ui/wall-map';

// Split at the WebView boundary. Expo bundles the embedded map as one file on phones.
const WallMap = lazy(() => import('@/ui/wall-map'));

// An explicit map link opens a fresh view. Tab changes keep the existing camera.
const START_VIEW: MapView = { bbox: [-111.797, 41.726, -111.763, 41.755], zoom: 13.5, width: 390, height: 750 };
const EDGE = Spacing.three;

export function MapScreen() {
  const { focus, visit } = useLocalSearchParams<{ focus?: string; visit?: string }>();
  const target = focus && focus !== 'logan' ? focus : undefined;
  const requested = useMapArea(target);
  if (target && requested.isPending) return <Loading />;
  if (target && requested.error) {
    return <Message title="Couldn’t open the map" detail={requested.error.message} onRetry={() => requested.refetch()} />;
  }
  return <Navigate key={visit ?? focus} target={requested.data} />;
}

function Navigate({ target }: { target?: MapArea | null }) {
  const { wide, width, height, navInset } = useGuideLayout();
  const [mapHeight, setMapHeight] = useState(0);
  const short = (mapHeight || height) - navInset < 450;
  const side = wide || (short && width >= 550);
  const panelWidth = Math.min(535, Math.max(wide ? 370 : 280, Math.round(width * (wide ? 0.365 : 0.42))));
  const theme = useTheme();
  const hrefs = useHrefs();
  const safe = useSafeAreaInsets();
  const mapRef = useRef<WallMapRef>(null);
  const places = useRef<FlatList<MapNode>>(null);
  const [view, setView] = useState<MapView>(START_VIEW);
  const [selection, setSelection] = useState<MapNode | null | undefined>(target ? null : undefined);
  const [sheet, setSheet] = useState<MapNode | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [trayHeight, setTrayHeight] = useState(84);
  const initialBounds = bounds(target);
  const start: MapStart = initialBounds ? { bounds: initialBounds } : { center: [-111.7814, 41.741], zoom: wide ? 14.2 : 13.1 };
  const featured = useArea(FEATURED_WALL.uuid);
  const path = target ? [...target.path, target] : featured.data?.path;
  const { dots, place, loading, error, retry, loadArea } = useMapDots(view, path?.map((p) => p.uuid));
  const { area, state, stateBounds } = place;
  const current = area ?? (target ? undefined : CANYON);
  const stats = useChildStats(current?.uuid ?? CANYON.uuid, !!current && current.uuid !== state?.uuid);
  const inFrame = dots.filter((d) => inView(d, view));
  const initial = inFrame.find((d) => d.uuid === FEATURED_WALL.uuid);
  // Only auto-select on the first visit. A deliberate deselection stays cleared.
  if (selection === undefined && initial) setSelection(initial);
  const selected = selection && dots.find((dot) => dot.uuid === selection.uuid);
  if (selection && !selected) {
    setSelection(null);
    setExpanded(false);
  }
  const listOpen = !!selected && expanded;
  const compact = !!selected && !expanded;
  const phoneHeight = Math.round(Math.max(0, (mapHeight || height) - safe.bottom) * 0.52) + safe.bottom;
  const bottom = !side && listOpen ? phoneHeight : navInset;
  const offset: [number, number] = side ? [0, 0] : [0, -bottom / 2 + 24];
  const request = useRef(0);
  const focused = useIsFocused();
  const setMapSheet = useContext(MapSheetVisibility);
  // Keep the island out of the way until the closing animation finishes.
  const coversBar = focused && !side && !!sheet && !error;
  useLayoutEffect(() => {
    if (!coversBar) return;
    setMapSheet(true);
    return () => setMapSheet(false);
  }, [coversBar, setMapSheet]);

  useEffect(() => {
    if (!coversBar || !listOpen) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setExpanded(false);
      return true;
    });
    return () => back.remove();
  }, [coversBar, listOpen]);

  useEffect(() => {
    if (selected?.uuid && !listOpen) places.current?.scrollToOffset({ offset: 0, animated: false });
  }, [selected?.uuid, listOpen]);

  function clear() {
    request.current++;
    setSelection(null);
    setExpanded(false);
  }

  function switchArea() {
    clear();
    if (stateBounds) mapRef.current?.overview?.(stateBounds);
    else if (view.center) mapRef.current?.moveTo?.(view.center.lng, view.center.lat, 6, false);
  }

  function showRoutes() {
    if (!selected) return;
    setSheet(selected);
    setExpanded(true);
  }

  async function choose(node: MapNode | null, pin = false) {
    if (!node) return clear();
    tap();
    if (node.uuid === selected?.uuid) return pin ? clear() : showRoutes();
    clear();
    const { lng, lat } = node.location;
    if (node.isLeaf) {
      setSelection(node);
      mapRef.current?.moveTo?.(lng, lat, view.zoom, true);
      return;
    }
    // A cluster should open far enough to reveal its children on the first tap.
    const visit = request.current;
    const cluster = await loadArea(node.uuid);
    if (visit !== request.current) return;
    const zoom = cluster ? splitZoom(cluster, view) : view.zoom + 2;
    mapRef.current?.moveTo?.(lng, lat, Math.max(view.zoom + 2, zoom), false);
  }

  const list = () => router.push(current ? hrefs.area(current.uuid) : EXPLORE);
  const areaName = current?.name ?? 'Climbing areas';
  const changeArea = 'Show ' + (state?.name ?? 'state') + ' from ' + areaName;
  const ordered = inFrame.filter((d) => d.uuid !== selected?.uuid).sort((a, b) => a.name.localeCompare(b.name));
  if (selected) ordered.unshift(selected);
  const panel = sheet && (!side || listOpen) ? (
    <PanelFrame wide={side} onClose={() => setExpanded(false)}>
      <WallPanel key={sheet.uuid} node={sheet} />
    </PanelFrame>
  ) : null;
  if (error) return <Message icon="cloud-offline-outline" title="Couldn't load the map" detail={error.message} onRetry={retry} />;
  return (
    <View style={styles.screen} onLayout={(e) => setMapHeight(e.nativeEvent.layout.height)}>
      {side ? (
        <View style={{ width: panelWidth, paddingTop: wide ? 0 : safe.top, paddingLeft: safe.left, paddingBottom: navInset, backgroundColor: theme.background }}>
          {listOpen ? panel : (
            <>
              <View style={[styles.head, short && { paddingTop: 0 }]}>
                <View style={styles.line}>
                  <MotionPressable kind="link" role="button" accessibilityLabel={changeArea} onPress={switchArea} style={styles.location}>
                    <Headline numberOfLines={1} style={[styles.title, { fontSize: Math.min(36, panelWidth * 0.067) }]}>{areaName}</Headline>
                    <Ionicons name="chevron-down" size={17} color={theme.textSecondary} />
                  </MotionPressable>
                  <FilterButton />
                </View>
                {short ? null : <AppText color="textSecondary" type="small">
                  {[state?.name !== areaName && state?.name, count(inFrame.length, 'place') + ' in view'].filter(Boolean).join(' · ')}
                </AppText>}
                <GradeChoices />
              </View>
              <FlatList<MapNode> ref={places} data={ordered} keyExtractor={(d) => d.uuid} contentContainerStyle={styles.places}
                renderItem={({ item }) => (
                  <GuidePlace place={item} large={wide} detail={gradeRange(stats?.[item.uuid])}
                    selected={item.uuid === selected?.uuid} onPress={() => choose(item)} />
                )}
                ListEmptyComponent={<AppText color="textSecondary" type="small">{loading ? 'Loading places…' : 'No places in view. Zoom out or change filters.'}</AppText>}
                ListFooterComponent={<View style={{ alignItems: 'flex-end' }}>
                  <SectionLink label={current ? 'Explore ' + current.name : 'Browse areas'} onPress={list} />
                </View>} />
            </>
          )}
        </View>
      ) : null}
      <View style={styles.map}>
        <Suspense fallback={<Loading />}>
          <WallMap
            ref={mapRef} start={start} dots={dots} selected={selected?.uuid ?? null}
            onSelect={async (node) => choose(node, true)}
            onViewChange={async (v) => setView(v)}
            panelHeight={bottom}
            panelOffsets={{ wall: expanded || side ? offset : [0, -34 - navInset / 2], area: [0, -navInset / 2] }}
            dom={{ ...DOM_WEBVIEW, style: styles.map, scrollEnabled: false, bounces: false }}
          />
        </Suspense>
        {loading && !selected && !inFrame.length ? (
          <View pointerEvents="none" style={[styles.loading, { backgroundColor: theme.raised }]}>
            <ActivityIndicator accessibilityLabel="Loading walls" color={theme.accent} />
          </View>
        ) : null}
        {!side && !listOpen ? (
          <View style={[styles.controls, { top: safe.top + EDGE, left: safe.left + EDGE, right: safe.right + EDGE }]}>
            <View style={[styles.toolbar, { backgroundColor: theme.background }]}>
              <MotionPressable role="button" kind="link" style={styles.location} accessibilityLabel={changeArea} onPress={switchArea}>
                {width >= 355 ? <Ionicons name="location-outline" size={20} color={theme.text} /> : null}
                <AppText style={styles.name} numberOfLines={1} adjustsFontSizeToFit>{areaName}</AppText>
                <Ionicons name="chevron-down" size={14} color={theme.textSecondary} />
              </MotionPressable>
              <MapAction label="List" icon="list-outline" onPress={list} />
              <FilterButton />
            </View>
            {short ? null : <GradeChoices />}
          </View>
        ) : null}
        {side || !short ? (
          <View pointerEvents="box-none" style={[styles.tools, {
            bottom: bottom + (side ? 26 : compact ? trayHeight + 42 : listOpen ? 36 : 32),
            right: safe.right + EDGE, left: EDGE,
          }]}>
            {compact ? (
              <View style={[styles.float, { backgroundColor: theme.background }]}>
                <MapAction label="Routes" icon="git-compare-outline" onPress={showRoutes} />
              </View>
            ) : !side && listOpen ? <FilterButton /> : null}
            <View style={[styles.zoom, side && { flexDirection: 'column' }]}>
              <View style={[styles.float, { backgroundColor: theme.background, flexDirection: side ? 'column' : 'row' }]}>
                <MapAction icon="add" label="Zoom in" hideText onPress={() => mapRef.current?.zoomBy?.(1)} />
                <MapAction icon="remove" label="Zoom out" hideText onPress={() => mapRef.current?.zoomBy?.(-1)} />
              </View>
              {selected ? <Directions wall={selected} /> : null}
            </View>
          </View>
        ) : null}
        {!side && compact && selected ? (
          <View style={[styles.tray, { bottom: navInset + 32, backgroundColor: theme.background }]} onLayout={(e) => setTrayHeight(e.nativeEvent.layout.height)}>
            <View style={styles.map}><GuidePlace tray place={selected} detail={gradeRange(stats?.[selected.uuid])} /></View>
          </View>
        ) : null}
        {!side && panel ? (
          <SlideIn open={listOpen} from="bottom" distance={phoneHeight + EDGE} onClosed={() => setSheet(null)}
            style={[styles.phonePanel, { height: phoneHeight }]}>
            {panel}
          </SlideIn>
        ) : null}
      </View>
    </View>
  );
}

function MapAction({ label, icon, onPress, hideText, disabled }: {
  label: string; icon: ComponentProps<typeof Ionicons>['name']; onPress: () => void; hideText?: boolean; disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <MotionPressable kind={hideText ? 'icon' : 'button'} role="button" disabled={disabled}
      accessibilityLabel={label} onPress={onPress} style={[styles.action, !hideText && { paddingHorizontal: 12 }, disabled && { opacity: 0.35 }]}>
      <Ionicons name={icon} size={19} color={theme.text} />
      {hideText ? null : <AppText style={styles.label}>{label}</AppText>}
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, flexDirection: 'row' },
  map: { flex: 1 },
  loading: { position: 'absolute', top: '48%', alignSelf: 'center', borderRadius: 24, padding: 12, boxShadow: Guide.shadow },
  controls: { position: 'absolute', maxWidth: 440 },
  toolbar: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, boxShadow: Guide.shadow, paddingLeft: 12 },
  location: { minHeight: TapTarget, flex: 1, flexDirection: 'row', gap: Spacing.one, alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '700', letterSpacing: -0.55, flexShrink: 1 },
  line: { flexDirection: 'row', alignItems: 'center' },
  title: { flexShrink: 1, lineHeight: 45, letterSpacing: -1 },
  head: { paddingHorizontal: Spacing.four, paddingTop: Spacing.five, paddingBottom: Spacing.two },
  places: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.four },
  tools: { position: 'absolute', flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
  zoom: { marginLeft: 'auto', flexDirection: 'row', gap: Spacing.two },
  float: { borderRadius: 13, boxShadow: Guide.shadow },
  action: { flexDirection: 'row', minWidth: 42, minHeight: TapTarget, alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  label: { fontWeight: '600', fontSize: 14 },
  tray: { position: 'absolute', width: '93%', alignSelf: 'center', maxWidth: 490, flexDirection: 'row',
    paddingVertical: Spacing.one, paddingHorizontal: Spacing.three, alignItems: 'center', borderRadius: 16, boxShadow: Guide.shadow },
  phonePanel: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
