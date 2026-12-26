import { useRef, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { type MapView, splitZoom } from '@/core/map';
import type { BBox, MapArea, MapNode } from '@/core/types';
import { useMapDots } from '@/data/queries';
import { IconButton, Message } from '@/ui/components';
import { DOM_WEBVIEW } from '@/ui/dom';
import { FilterButton } from '@/ui/filters';
import { AreaPanel, PanelFrame, SlideIn, WallPanel } from '@/ui/map-panels';
import WallMap, { type MapStart, type WallMapRef } from '@/ui/wall-map';

/** The lower 48 states, which a wide map opens on. */
const USA_BOUNDS: BBox = [-125, 24, -66, 50];
/**
 * Where a phone's map opens: Utah and the states around it, where the first
 * walls in 3D are. The whole country doesn't fit a screen that narrow without
 * the states' dots and names piling onto each other.
 */
const PHONE_START: MapStart = { center: [-111.5, 40], zoom: 4.6 };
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
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;
  // Where the map opens is decided once, from the screen it first has.
  const [start] = useState<MapStart>(() => (wide ? { bounds: USA_BOUNDS } : PHONE_START));
  // Replaced by the real view as soon as the map loads.
  const [view, setView] = useState<MapView>({ bbox: USA_BOUNDS, zoom: 3, width: 1, height: 1 });
  const [selection, setSelection] = useState<Selection | null>(null);
  const [mapHeight, setMapHeight] = useState(0);
  const { dots, split, error, retry } = useMapDots(view);
  const safe = useSafeAreaInsets();
  const mapRef = useRef<WallMapRef>(null);

  // Zooming out or panning away can fold the picked dot into its parent. That closes its panel for good,
  // rather than reopening it when the dot comes back. A dot only counts once the map has shown it, since
  // one picked from a list may not have loaded yet.
  const selected = selection?.node ?? null;
  const onMap = selected != null && (dots.some((d) => d.uuid === selected.uuid) || split.includes(selected.uuid));
  if (selection && onMap && !selection.seen) setSelection({ ...selection, seen: true });
  if (selection?.seen && !onMap) setSelection(null);
  // The last dot picked stays in its panel while the panel slides away.
  const [shown, setShown] = useState<MapNode | null>(null);
  if (selected && selected !== shown) setShown(selected);

  if (error) return <Message icon="cloud-offline-outline" title="Couldn't load the map" detail={error.message} onRetry={retry} />;

  const phoneHeight = Math.round(mapHeight * PHONE_SHARE);
  // How far a panel reaches in from its edge, margins included.
  const covers = wide ? PANEL_WIDTH + 2 * EDGE : phoneHeight;
  const offset: [number, number] = wide ? [covers / 2, 0] : [0, -covers / 2];
  const close = () => setSelection(null);
  /**
   * A wall or area picked from `parent`'s list: opens its panel and moves the map to it, zoomed in at
   * least far enough for `parent` to split so it shows. An area zooms in a step more, as a tap does.
   */
  const pick = (node: MapNode, parent: MapArea) => {
    setSelection({ node, seen: false });
    const zoom = Math.max(node.isLeaf ? view.zoom : view.zoom + 2, splitZoom(parent, view));
    mapRef.current?.moveTo(node.location.lng, node.location.lat, zoom, node.isLeaf);
  };

  return (
    <View style={styles.screen} onLayout={(e) => setMapHeight(e.nativeEvent.layout.height)}>
      <WallMap
        ref={mapRef}
        start={start}
        dots={dots}
        selected={selected?.uuid ?? null}
        onSelect={async (node) => setSelection(node && { node, seen: false })}
        onViewChange={async (v) => setView(v)}
        panelOffsets={{ wall: offset, area: offset }}
        dom={{ ...DOM_WEBVIEW, style: styles.screen, scrollEnabled: false, bounces: false }}
      />
      {/* Top right, clear of a picked dot's panel. Small round buttons, so they cover as little of the map as they can. */}
      <View style={[styles.controls, { top: safe.top + EDGE, right: safe.right + EDGE }]}>
        {/* Dots with no routes that match the filters are left off the map. */}
        <FilterButton />
        {/* Phones pinch to zoom. The buttons are for a mouse. */}
        {Platform.OS === 'web' ? (
          <>
            <IconButton icon="add" label="Zoom in" onPress={() => mapRef.current?.zoomBy(1)} variant="raised" />
            <IconButton icon="remove" label="Zoom out" onPress={() => mapRef.current?.zoomBy(-1)} variant="raised" />
          </>
        ) : null}
      </View>
      {shown ? (
        <SlideIn
          open={selected != null}
          from={wide ? 'left' : 'bottom'}
          distance={covers + EDGE}
          onClosed={() => setShown(null)}
          style={wide ? [styles.widePanel, { top: safe.top + EDGE }] : [styles.phonePanel, { height: phoneHeight }]}>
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
  controls: { position: 'absolute', gap: Spacing.two },
  // The credits are bottom right, so a panel down the left leaves them clear.
  widePanel: { position: 'absolute', left: EDGE, bottom: EDGE, width: PANEL_WIDTH },
  phonePanel: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
