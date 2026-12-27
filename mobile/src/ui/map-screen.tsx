import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Guide, Spacing, TapTarget } from '@/constants/theme';
import { type MapView, splitZoom } from '@/core/map';
import type { BBox, MapArea, MapNode } from '@/core/types';
import { useArea, useMapDots } from '@/data/queries';
import { useTheme } from '@/hooks/use-theme';
import { GradeChoices } from '@/ui/guide/grades';
import { CANYON } from '@/ui/guide/media';
import { WallPoster } from '@/ui/guide/poster';
import { FEATURED_WALL } from '@/ui/home/featured-wall';
import { CLIP, Display } from '@/ui/kit';
import { MotionPressable } from '@/ui/motion';
import { EXPLORE, useHrefs } from '@/ui/nav';
import { Button, IconButton, Message } from '@/ui/components';
import { DOM_WEBVIEW } from '@/ui/dom';
import { FilterButton } from '@/ui/filters';
import { AreaPanel, PanelFrame, SlideIn, WallPanel } from '@/ui/map-panels';
import WallMap, { type MapStart, type WallMapRef } from '@/ui/wall-map';

// Start close enough to see the walls, with a single tap back to the national view.
const USA_BOUNDS: BBox = [-125, 24, -66, 50];
const START_VIEW: MapView = { bbox: [-111.797, 41.726, -111.763, 41.755], zoom: 13.5, width: 390, height: 750 };
const LOGAN = { center: [-111.7802, 41.741], zoom: 13.5 } satisfies MapStart;
/** From this width a panel sits down the left of the map instead of over its bottom. */
const WIDE = 900;
const PANEL_WIDTH = 380;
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
  const { width, height } = useWindowDimensions();
  const [mapHeight, setMapHeight] = useState(0);
  const short = (mapHeight || height) < 450;
  // Landscape phones have room beside the map, but not for a card and toolbar below it.
  const wide = width >= WIDE || (short && width >= 550);
  const panelWidth = Math.min(PANEL_WIDTH, Math.round(width * 0.48));
  const narrow = width < 368;
  const theme = useTheme();
  const hrefs = useHrefs();
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const navigation = useNavigation<{ setParams(params: { focus?: string }): void }>();
  const [expanded, setExpanded] = useState(false);
  const [initial, setInitial] = useState(true);
  // Replaced by the real view as soon as the map loads.
  const [view, setView] = useState<MapView>(START_VIEW);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [trayHeight, setTrayHeight] = useState(122);
  const path = useArea(FEATURED_WALL.uuid).data?.path;
  const { dots, split, loading, error, retry } = useMapDots(view, path?.map((parent) => parent.uuid));
  const safe = useSafeAreaInsets();
  const mapRef = useRef<WallMapRef>(null);

  const [lng, lat] = LOGAN.center;
  const [west, south, east, north] = view.bbox;
  const inCanyon = view.zoom >= 11 && (split.includes(CANYON.uuid) ||
    (west <= lng && east >= lng && south <= lat && north >= lat));
  const visible = dots.filter((dot) => dot.isLeaf && dot.location.lng >= west && dot.location.lng <= east &&
    dot.location.lat >= south && dot.location.lat <= north).sort((a, b) => a.location.lng - b.location.lng);
  const featured = visible.find((dot) => dot.uuid === FEATURED_WALL.uuid);
  if (initial && inCanyon && featured) {
    setInitial(false);
    if (!short) setSelection({ node: featured, seen: true });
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

  // Home can reopen the canyon after the user has already panned elsewhere.
  useEffect(() => {
    if (focus === 'logan') {
      mapRef.current?.moveTo(lng, lat, LOGAN.zoom, true);
      navigation.setParams({ focus: undefined });
    }
  }, [focus, navigation, lng, lat]);

  // Zooming out or panning away can fold the picked dot into its parent. That closes its panel for good,
  // rather than reopening it when the dot comes back. A dot only counts once the map has shown it, since
  // one picked from a list may not have loaded yet.
  const selected = selection?.node ?? null;
  const onMap = selected != null && (dots.some((d) => d.uuid === selected.uuid) || split.includes(selected.uuid));
  if (selection && onMap && !selection.seen) setSelection({ ...selection, seen: true });
  if (selection?.seen && !onMap) {
    setSelection(null);
    setExpanded(false);
  }
  // The last dot picked stays in its panel while the panel slides away.
  const compact = !!selected?.isLeaf && !expanded && !short;
  const listOpen = !!selected && !compact;
  const [shown, setShown] = useState<MapNode | null>(null);
  if (selected && selected !== shown && listOpen) setShown(selected);

  if (error) return <Message icon="cloud-offline-outline" title="Couldn't load the map" detail={error.message} onRetry={retry} />;

  const phoneHeight = Math.round(mapHeight * PHONE_SHARE);
  // How far a panel reaches in from its edge, margins included.
  const covers = wide ? panelWidth + safe.left + 2 * EDGE : phoneHeight;
  const offset: [number, number] = wide ? [covers / 2, 0] : [0, -covers / 2 + (short ? 0 : 24)];
  const close = () => {
    setInitial(false);
    setExpanded(false);
    setSelection(null);
  };
  function step(dir: number) {
    const i = visible.findIndex((dot) => dot.uuid === selected?.uuid);
    const node = visible[(i + dir + visible.length) % visible.length];
    setSelection({ node, seen: true });
    mapRef.current?.moveTo(node.location.lng, node.location.lat, view.zoom, true);
  }
  /**
   * A wall or area picked from `parent`'s list: opens its panel and moves the map to it, zoomed in at
   * least far enough for `parent` to split so it shows. An area zooms in a step more, as a tap does.
   */
  const pick = (node: MapNode, parent: MapArea) => {
    setExpanded(false);
    setSelection({ node, seen: false });
    const zoom = Math.max(node.isLeaf ? view.zoom : view.zoom + 2, splitZoom(parent, view));
    mapRef.current?.moveTo(node.location.lng, node.location.lat, zoom, node.isLeaf);
  };

  return (
    <View style={styles.screen} onLayout={(e) => setMapHeight(e.nativeEvent.layout.height)}>
      <WallMap
        ref={mapRef}
        start={LOGAN}
        dots={dots}
        selected={selected?.uuid ?? null}
        onSelect={async (node) => {
          setInitial(false);
          setExpanded(false);
          setSelection(node && { node, seen: false });
        }}
        onViewChange={async (v) => setView(v)}
        panelHeight={listOpen && !wide ? phoneHeight : 0}
        panelOffsets={{ wall: short || expanded ? offset : [0, -34], area: offset }}
        dom={{ ...DOM_WEBVIEW, style: styles.screen, scrollEnabled: false, bounces: false }}
      />
      {loading && !selected && !visible.length && inCanyon ? (
        <View pointerEvents="none" style={[styles.loading, { backgroundColor: theme.raised }]}>
          <ActivityIndicator accessibilityLabel="Loading walls" color={theme.accent} />
        </View>
      ) : null}
      {!listOpen || (wide && !short) ? (
        <View style={[styles.controls, { top: safe.top + EDGE, right: safe.right + EDGE },
          wide ? { width: 390 } : { left: safe.left + EDGE }]}>
          <View style={[styles.toolbar, { backgroundColor: theme.raised }]}>
            <MotionPressable role="button" kind="link" style={styles.location}
              accessibilityLabel={inCanyon ? 'Show the United States' : 'Return to Logan Canyon'}
              onPress={() => {
                close();
                if (inCanyon) mapRef.current?.overview(USA_BOUNDS);
                else {
                  setInitial(true);
                  mapRef.current?.moveTo(lng, lat, LOGAN.zoom, true);
                }
              }}>
              {!narrow ? <Ionicons name={inCanyon ? 'location-outline' : 'earth-outline'} size={21} color={theme.text} /> : null}
              <Display style={[styles.name, narrow && { fontSize: 16 }]} numberOfLines={1}>{inCanyon ? CANYON.name : 'USA'}</Display>
              <Ionicons name="swap-horizontal" size={16} color={theme.textSecondary} />
            </MotionPressable>
            <Button size="small" variant="onCard" label="List" icon={narrow ? undefined : "list"} onPress={() => router.push(inCanyon ? hrefs.area(CANYON.uuid) : EXPLORE)} />
            <FilterButton />
          </View>
          {short ? null : <GradeChoices />}
        </View>
      ) : null}
      {!listOpen || wide || !short ? (
        <View pointerEvents="box-none" style={[styles.tools, {
          bottom: compact ? trayHeight + 48 : listOpen && !wide ? phoneHeight + 40 : 40,
          right: safe.right + EDGE,
        }]}>
          {listOpen && (!wide || short) ? <FilterButton /> : null}
          {compact ? (
            <Button label="Routes" icon="list" variant="onCard" onPress={() => setExpanded(true)} />
          ) : null}
          <View style={[styles.zoom, { backgroundColor: theme.raised }]}>
            <IconButton icon="add" label="Zoom in" onPress={() => mapRef.current?.zoomBy(1)} variant="onCard" />
            <IconButton icon="remove" label="Zoom out" onPress={() => mapRef.current?.zoomBy(-1)} variant="onCard" />
            <IconButton icon="locate-outline" label="Center Logan Canyon" onPress={() => {
              close();
              setInitial(true);
              mapRef.current?.moveTo(lng, lat, LOGAN.zoom, true);
            }} variant="onCard" />
          </View>
        </View>
      ) : null}
      {compact ? (
        <View style={styles.tray} onLayout={(e) => setTrayHeight(e.nativeEvent.layout.height)}>
          <IconButton icon="chevron-back" label="Previous wall" variant="glass" disabled={visible.length < 2} onPress={() => step(-1)} />
          <View style={styles.screen}><WallPoster uuid={selected.uuid} name={selected.name} total={selected.totalClimbs} compact /></View>
          <IconButton icon="chevron-forward" label="Next wall" variant="glass" disabled={visible.length < 2} onPress={() => step(1)} />
        </View>
      ) : null}
      {shown && !compact ? (
        <SlideIn
          open={listOpen}
          from={wide ? 'left' : 'bottom'}
          distance={covers + EDGE}
          onClosed={() => setShown(null)}
          style={wide ? [styles.widePanel, { top: safe.top + EDGE, width: panelWidth, left: safe.left + EDGE }] : [styles.phonePanel, { height: phoneHeight }]}>
          <PanelFrame wide={wide}>
            {shown.isLeaf ? (
              <WallPanel key={shown.uuid} node={shown} onClose={close} />
            ) : (
              <AreaPanel key={shown.uuid} node={shown} onPick={pick} onClose={close} />
            )}
          </PanelFrame>
        </SlideIn>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: { position: 'absolute', top: '48%', alignSelf: 'center', borderRadius: 24, padding: Spacing.three - Spacing.one, boxShadow: Guide.shadow },
  controls: { position: 'absolute', maxWidth: 430 },
  toolbar: { flexDirection: 'row', alignItems: 'center', borderRadius: 34, boxShadow: Guide.shadow, paddingLeft: Spacing.three, paddingVertical: Spacing.half },
  location: { minHeight: TapTarget, flex: 1, flexDirection: 'row', gap: Spacing.one, alignItems: 'center' },
  name: { fontSize: 18, letterSpacing: -0.65, flexShrink: 1 },
  tools: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  zoom: { flexDirection: 'row', borderRadius: 32, boxShadow: Guide.shadow },
  tray: { position: 'absolute', bottom: 34, width: '94%', alignSelf: 'center', maxWidth: 490, flexDirection: 'row',
    alignItems: 'center', backgroundColor: Guide.ink, borderRadius: 20, overflow: CLIP, boxShadow: Guide.shadow },
  // The credits are bottom right, so a panel down the left leaves them clear.
  widePanel: { position: 'absolute', bottom: EDGE },
  phonePanel: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
