import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { type ComponentProps, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Guide, Spacing, TapTarget } from '@/constants/theme';
import { type MapView, splitZoom } from '@/core/map';
import type { BBox, MapArea, MapNode } from '@/core/types';
import { useArea, useMapDots } from '@/data/queries';
import { useGuideLayout } from '@/hooks/use-guide-layout';
import { useTheme } from '@/hooks/use-theme';
import { climbCount, count, Message } from '@/ui/components';
import { DOM_WEBVIEW } from '@/ui/dom';
import { FilterButton } from '@/ui/filters';
import { SectionLink } from '@/ui/guide/controls';
import { useCanyonWalls } from '@/ui/guide/discover';
import { GradeChoices } from '@/ui/guide/grades';
import { CANYON } from '@/ui/guide/media';
import { gradeRange, GuidePlace } from '@/ui/guide/place';
import { tap } from '@/ui/haptics';
import { FEATURED_WALL } from '@/ui/home/featured-wall';
import { Headline } from '@/ui/kit';
import { AreaPanel, PanelFrame, SlideIn, WallPanel } from '@/ui/map-panels';
import { MotionPressable } from '@/ui/motion';
import { EXPLORE, useHrefs } from '@/ui/nav';
import { AppText } from '@/ui/text';
import WallMap, { type MapStart, type WallMapRef } from '@/ui/wall-map';

// Start close enough to see the walls, with a single tap back to the national view.
const USA_BOUNDS: BBox = [-125, 24, -66, 50];
const START_VIEW: MapView = { bbox: [-111.797, 41.726, -111.763, 41.755], zoom: 13.5, width: 390, height: 750 };
const LOGAN = { center: [-111.7814, 41.741], zoom: 14.2 } satisfies MapStart;
const EDGE = Spacing.three;
/** On a phone, a panel covers about the bottom half of the map. */
const PHONE_SHARE = 0.52;

/** The picked dot, and whether the map has shown it since, as a dot or split into its children. */
interface Selection {
  node: MapNode;
  seen: boolean;
}

/**
 * Crags and walls on a map. Picking a wall opens its panel, with its routes and
 * the way to its page; picking an area opens a list of what's in it. The map
 * moves the picked dot into the middle of what the panel leaves showing.
 */
export function MapScreen() {
  const { wide, width, height } = useGuideLayout();
  const [mapHeight, setMapHeight] = useState(0);
  const short = (mapHeight || height) < 450;
  const side = wide || (short && width >= 550);
  const panelWidth = Math.min(535, Math.max(wide ? 370 : 280, Math.round(width * (wide ? 0.365 : 0.42))));
  const theme = useTheme();
  const hrefs = useHrefs();
  const { area, walls, stats } = useCanyonWalls();
  const [expanded, setExpanded] = useState(false);
  const [initial, setInitial] = useState(true);
  const [view, setView] = useState<MapView>(START_VIEW);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [trayHeight, setTrayHeight] = useState(84);
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const navigation = useNavigation<{ setParams(params: { focus?: string }): void }>();
  const path = useArea(FEATURED_WALL.uuid).data?.path;
  const { dots, split, loading, error, retry } = useMapDots(view, path?.map((parent) => parent.uuid));
  const safe = useSafeAreaInsets();
  const mapRef = useRef<WallMapRef>(null);

  const [lng, lat] = LOGAN.center;
  const loganZoom = wide ? LOGAN.zoom : 13.1;
  const [west, south, east, north] = view.bbox;
  const inCanyon = view.zoom >= 11 && (split.includes(CANYON.uuid) ||
    (west <= lng && east >= lng && south <= lat && north >= lat));
  const inFrame = dots.filter((dot) => dot.location.lng >= west && dot.location.lng <= east &&
    dot.location.lat >= south && dot.location.lat <= north);
  const visible = inFrame.filter((dot) => dot.isLeaf).sort((a, b) => a.location.lng - b.location.lng);
  const featured = visible.find((dot) => dot.uuid === FEATURED_WALL.uuid);
  if (initial && inCanyon && featured) {
    setInitial(false);
    setSelection({ node: featured, seen: true });
  }

  const [seenFocus, setSeenFocus] = useState(focus);
  if (focus !== seenFocus) {
    setSeenFocus(focus);
    if (focus === 'logan') {
      setExpanded(false);
      setSelection(null);
      setInitial(true);
    }
  }
  useEffect(() => {
    if (focus === 'logan') {
      mapRef.current?.moveTo(lng, lat, loganZoom, true);
      navigation.setParams({ focus: undefined });
    }
  }, [focus, navigation, lng, lat, loganZoom]);

  // The selection can arrive from a list before its parent has split on the map.
  const selected = selection?.node ?? null;
  const onMap = selected != null && (dots.some((d) => d.uuid === selected.uuid) || split.includes(selected.uuid));
  if (selection && onMap && !selection.seen) setSelection({ ...selection, seen: true });
  if (selection?.seen && !onMap) {
    setSelection(null);
    setExpanded(false);
  }
  const compact = !!selected?.isLeaf && !expanded;
  const listOpen = !!selected && !compact;
  const [shown, setShown] = useState<MapNode | null>(null);
  if (selected && selected !== shown && listOpen) setShown(selected);

  if (error) return <Message icon="cloud-offline-outline" title="Couldn't load the map" detail={error.message} onRetry={retry} />;

  const phoneHeight = Math.round(mapHeight * PHONE_SHARE);
  const offset: [number, number] = side ? [0, 0] : [0, -phoneHeight / 2 + 24];
  function close() {
    setInitial(false);
    setExpanded(false);
    setSelection(null);
  }
  function center() {
    close();
    setInitial(true);
    mapRef.current?.moveTo(lng, lat, loganZoom, true);
  }
  function switchArea() {
    if (!inCanyon) return center();
    close();
    mapRef.current?.overview(USA_BOUNDS);
  }
  function choose(node: MapNode, parent?: MapArea) {
    tap();
    if (node.uuid === selected?.uuid && node.isLeaf) return setExpanded(true);
    setInitial(false);
    setExpanded(false);
    setSelection({ node, seen: !parent });
    const zoom = Math.max(node.isLeaf ? view.zoom : view.zoom + 2, parent ? splitZoom(parent, view) : 0);
    mapRef.current?.moveTo(node.location.lng, node.location.lat, zoom, node.isLeaf);
  }
  function step(dir: number) {
    const i = visible.findIndex((dot) => dot.uuid === selected?.uuid);
    choose(visible[(i + dir + visible.length) % visible.length]);
  }

  const list = () => router.push(inCanyon ? hrefs.area(CANYON.uuid) : EXPLORE);
  const areaName = inCanyon ? CANYON.name : 'USA';
  const changeArea = inCanyon ? 'Show the United States' : 'Return to Logan Canyon';
  const ordered = [...inFrame].sort((a, b) =>
    Number(b.uuid === FEATURED_WALL.uuid) - Number(a.uuid === FEATURED_WALL.uuid) || a.name.localeCompare(b.name));
  const panel = shown && !compact ? (
    <PanelFrame wide={side}>
      {shown.isLeaf ? (
        <WallPanel key={shown.uuid} node={shown} onClose={close} />
      ) : (
        <AreaPanel key={shown.uuid} node={shown} onPick={choose} onClose={close} />
      )}
    </PanelFrame>
  ) : null;
  return (
    <View style={styles.screen} onLayout={(e) => setMapHeight(e.nativeEvent.layout.height)}>
      {side ? (
        <View style={{ width: panelWidth, paddingTop: wide ? 0 : safe.top, paddingLeft: safe.left, backgroundColor: theme.background }}>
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
                  {inCanyon && area.data ? ['Utah', count(walls.length, 'wall'), climbCount(area.data.totalClimbs)].join(' · ') : count(inFrame.length, 'place') + ' in view'}
                </AppText>}
                <GradeChoices />
              </View>
              <FlatList data={ordered} keyExtractor={(d) => d.uuid} contentContainerStyle={styles.places}
                renderItem={({ item }) => (
                  <GuidePlace place={item} large={wide} detail={gradeRange(stats?.[item.uuid])}
                    selected={item.uuid === selected?.uuid} onPress={() => choose(item)} />
                )}
                ListEmptyComponent={<AppText color="textSecondary" type="small">{loading ? 'Loading places…' : 'No places in view. Zoom out or change filters.'}</AppText>}
                ListFooterComponent={<View style={{ alignItems: 'flex-end' }}>
                  <SectionLink label={inCanyon && walls.length ? 'All ' + count(walls.length, 'wall') : 'Browse areas'} onPress={list} />
                </View>} />
            </>
          )}
        </View>
      ) : null}
      <View style={styles.map}>
        <WallMap
          ref={mapRef} start={{ ...LOGAN, zoom: loganZoom }} dots={dots} selected={selected?.uuid ?? null}
          onSelect={async (node) => {
            setInitial(false);
            setExpanded(false);
            setSelection(node && { node, seen: false });
          }}
          onViewChange={async (v) => setView(v)}
          panelHeight={listOpen && !side ? phoneHeight : 0}
          panelOffsets={{ wall: expanded || side ? offset : [0, -34], area: offset }}
          dom={{ ...DOM_WEBVIEW, style: styles.map, scrollEnabled: false, bounces: false }}
        />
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
            bottom: side ? 26 : compact ? trayHeight + 34 : listOpen ? phoneHeight + 36 : 28,
            right: safe.right + EDGE, left: EDGE,
          }]}>
            {compact ? (
              <View style={[styles.float, { backgroundColor: theme.background }]}>
                <MapAction label="Routes" icon="git-compare-outline" onPress={() => setExpanded(true)} />
              </View>
            ) : !side && listOpen ? <FilterButton /> : null}
            <View style={[styles.zoom, side && { flexDirection: 'column' }]}>
              <View style={[styles.float, { backgroundColor: theme.background, flexDirection: side ? 'column' : 'row' }]}>
                <MapAction icon="add" label="Zoom in" hideText onPress={() => mapRef.current?.zoomBy(1)} />
                <MapAction icon="remove" label="Zoom out" hideText onPress={() => mapRef.current?.zoomBy(-1)} />
              </View>
              <View style={[styles.float, { backgroundColor: theme.background }]}>
                <MapAction icon="navigate-outline" label="Center Logan Canyon" hideText onPress={center} />
              </View>
            </View>
          </View>
        ) : null}
        {!side && compact && selected ? (
          <View style={[styles.tray, { backgroundColor: theme.background }]} onLayout={(e) => setTrayHeight(e.nativeEvent.layout.height)}>
            <MapAction icon="chevron-back" label="Previous wall" hideText disabled={visible.length < 2} onPress={() => step(-1)} />
            <View style={styles.map}><GuidePlace tray place={selected} detail={gradeRange(stats?.[selected.uuid])} /></View>
            <MapAction icon="chevron-forward" label="Next wall" hideText disabled={visible.length < 2} onPress={() => step(1)} />
          </View>
        ) : null}
        {!side && panel ? (
          <SlideIn open={listOpen} from="bottom" distance={phoneHeight + EDGE} onClosed={() => setShown(null)}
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
  tray: { position: 'absolute', bottom: 27, width: '93%', alignSelf: 'center', maxWidth: 490, flexDirection: 'row',
    paddingVertical: Spacing.two, alignItems: 'center', borderRadius: 16, boxShadow: Guide.shadow },
  phonePanel: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
