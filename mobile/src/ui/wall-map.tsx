'use dom';

// A DOM component: MapLibre runs as-is on web and in a WebView on iOS and
// Android, so the map works in Expo Go with no native build.
import { type DOMImperativeFactory, useDOMImperativeHandle } from 'expo/dom';
import type { ExpressionSpecification, MapLibreEvent, Map as MapLibreMap } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { type Ref, useEffect, useRef, useState } from 'react';
import { AttributionControl, Layer, Map, type MapRef, Marker, Source } from 'react-map-gl/maplibre';

import type { MapView } from '@/core/map';
import type { BBox, MapNode, Uuid } from '@/core/types';
import type { MapDot } from '@/data/queries';
import mapLib from '@/ui/map-relief';

/** Moves the map from outside it, such as when a panel's list picks a dot. */
export interface WallMapRef extends DOMImperativeFactory {
  /**
   * Takes lng, lat, zoom and whether the dot is a wall. Arguments cross the bridge to the webview as JSON,
   * so they're untyped here.
   */
  moveTo: DOMImperativeFactory[string];
  /** Zooms in or out by this many levels, for the screen's own zoom buttons. */
  zoomBy: DOMImperativeFactory[string];
  overview: DOMImperativeFactory[string];
}

/** Where the map opens: on a box to fit, or at a point and zoom. */
export type MapStart = { bounds: BBox } | { center: [number, number]; zoom: number };

// OpenFreeMap needs no key. Its style carries the OpenFreeMap, OpenMapTiles
// and OpenStreetMap credits, shown by the attribution control.
const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

// The base map is light in both themes, so dots use fixed colors.
const BLACK = '#333e36';
const WHITE = '#FFFFFF';
const MODEL = '#345948';
const SELECTED = '#93482e';

const KIND: ExpressionSpecification = ['get', 'kind'];
/** A dot's size up close: areas grow with their route count, a wall with a model is medium, other walls are small. */
const RADIUS: ExpressionSpecification = [
  'match',
  KIND,
  'area',
  ['interpolate', ['linear'], ['number', ['get', 'climbs'], 0], 1, 12, 100, 15, 1000, 20, 10000, 26],
  'model',
  20,
  15,
];
/** Dots are full size from the NEAR zoom in, and FAR_SCALE of it from the FAR zoom out. */
const NEAR = 4.5;
const FAR = 2.5;
const FAR_SCALE = 0.6;

export default function WallMap({
  start,
  dots,
  selected,
  onSelect,
  onViewChange,
  panelOffsets,
  panelHeight,
  ref,
}: {
  /** Read once, when the map is first shown. */
  start: MapStart;
  dots: MapDot[];
  selected: Uuid | null;
  /** The tapped dot, as drawn, or null for a tap on the map. */
  onSelect: (node: MapNode | null) => Promise<void>;
  onViewChange: (view: MapView) => Promise<void>;
  /**
   * Where a picked wall or area is moved to, in pixels from the middle of the map, so the panel it opens
   * doesn't cover it.
   */
  panelHeight: number;
  panelOffsets: { wall: [number, number]; area: [number, number] };
  ref?: Ref<WallMapRef>;
  dom?: import('expo/dom').DOMProps;
}) {
  const [beforeRoads, setBeforeRoads] = useState<string>();
  const [cursor, setCursor] = useState('');
  const mapRef = useRef<MapRef>(null);
  const hovered = useRef<string | null>(null);

  // Change just the two dots involved, without rebuilding the GeoJSON on mouse moves.
  function highlight(map: MapLibreMap, id: string | null) {
    if (id === hovered.current) return;
    if (hovered.current) map.removeFeatureState({ source: 'dots', id: hovered.current }, 'hover');
    if (id) map.setFeatureState({ source: 'dots', id }, { hover: true });
    hovered.current = id;
  }

  // The handle below outlives renders, so it reads the offsets from here.
  const offsets = useRef(panelOffsets);
  useEffect(() => {
    const previous = offsets.current;
    offsets.current = panelOffsets;
    // Rotating a phone can move the list from below the map to its left.
    // Keep the pin clear of it without interrupting ordinary pans.
    const map = mapRef.current?.getMap();
    const dot = selected && dots.find((d) => d.uuid === selected);
    if (!dot || !map) return;
    const key = dot.isLeaf ? 'wall' : 'area';
    const offset = panelOffsets[key];
    if (offset[0] !== previous[key][0] || offset[1] !== previous[key][1]) {
      map.easeTo({ center: [dot.location.lng, dot.location.lat], offset });
    }
  }, [panelOffsets, selected, dots]);

  /** Moves a picked dot into the middle of the map its panel leaves showing. */
  const moveTo = (map: MapLibreMap, center: [number, number], zoom: number, wall: boolean) => {
    map.easeTo({ center, zoom, offset: wall ? offsets.current.wall : offsets.current.area });
  };

  useDOMImperativeHandle(
    ref ?? null,
    () => ({
      moveTo(...args) {
        const [lng, lat, zoom, wall] = args as [number, number, number, boolean];
        const map = mapRef.current?.getMap();
        if (map) moveTo(map, [lng, lat], zoom, wall);
      },
      overview(...args) {
        const [bounds, maxZoom = 15] = args as [BBox, number?];
        mapRef.current?.getMap().fitBounds(bounds, { padding: 36, maxZoom, duration: 650 });
      },
      zoomBy(...args) {
        const [levels] = args as [number];
        const map = mapRef.current?.getMap();
        if (map) map.easeTo({ zoom: map.getZoom() + levels });
      },
    }),
    [],
  );

  const reportView = ({ target: map }: MapLibreEvent) => {
    const { clientWidth: width, clientHeight: height } = map.getContainer();
    if (!width || !height) return;
    const b = map.getBounds();
    onViewChange({ bbox: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], zoom: map.getZoom(), width, height, center: { lng: map.getCenter().lng, lat: map.getCenter().lat } });
  };

  return (
    <Map
      ref={mapRef}
      mapLib={mapLib}
      initialViewState={'bounds' in start ? { bounds: start.bounds, fitBoundsOptions: { padding: 42, maxZoom: 15 } } : { longitude: start.center[0], latitude: start.center[1], zoom: start.zoom }}
      mapStyle={STYLE_URL}
      // Isolated so MapLibre's controls, which set their own z-index, stay under panels drawn over the map on web.
      style={{ position: 'absolute', inset: 0, isolation: 'isolate' }}
      attributionControl={false}
      cursor={cursor}
      interactiveLayerIds={['dot-hit']}
      onMouseEnter={() => setCursor('pointer')}
      onMouseMove={(e) => highlight(e.target, e.features?.[0]?.properties?.uuid ?? null)}
      onMouseLeave={(e) => {
        setCursor('');
        highlight(e.target, null);
      }}
      onLoad={(event) => {
        const layers = event.target.getStyle().layers;
        const firstRoad = layers.find((l) => l.type === 'line' && l['source-layer'] === 'transportation');
        setBeforeRoads(firstRoad?.id ?? layers.find((l) => l.type === 'symbol')?.id);
        reportView(event);
      }}
      onMoveEnd={reportView}
      onResize={reportView}
      onClick={(e) => {
        // Hit targets can overlap. The closest pin wins, even when
        // the data source put its neighbour on top.
        const distance = (point: number[]) => e.target.project([point[0], point[1]]).dist(e.point);
        const feature = e.features?.reduce((nearest, f) => f.geometry.type === 'Point' &&
          nearest.geometry.type === 'Point' && distance(f.geometry.coordinates) < distance(nearest.geometry.coordinates)
          ? f : nearest, e.features[0]);
        if (feature?.geometry.type !== 'Point') {
          onSelect(null);
          return;
        }
        const [lng, lat] = feature.geometry.coordinates;
        const { uuid, name, climbs, kind } = feature.properties as { uuid: Uuid; name: string; climbs: number; kind: string };
        // Sent whole, since the screen's own dots may have moved on by the time this arrives.
        onSelect({ uuid, name, totalClimbs: climbs, isLeaf: kind !== 'area', location: { lng, lat } });
      }}>
      {/* The zoom buttons are the screen's own round ones, drawn over the map, rather than MapLibre's square ones. */}
      <AttributionControl
        position="bottom-right"
        compact={false}
        customAttribution={'<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Terrain credits</a> · USGS'}
        style={{ fontSize: '10px', lineHeight: '14px', margin: 0, marginBottom: panelHeight, maxWidth: '100vw' }}
      />
      {beforeRoads ? (
        <Source id="relief-tiles" type="raster" tiles={['relief://{z}/{x}/{y}.png']} tileSize={256} maxzoom={14}>
          <Layer id="relief" type="raster" beforeId={beforeRoads}
            paint={{ 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0.28, 8, 0.52, 12, 0.84, 15, 0.84, 18, 0.38] }} />
        </Source>
      ) : null}
      <Source id="dots" type="geojson" promoteId="uuid" data={toGeoJson(dots, selected)}>
        {/* Invisible, larger circles so small dots are easy to tap. */}
        <Layer id="dot-hit" type="circle" paint={{ 'circle-radius': 28, 'circle-opacity': 0 }} />
        {/* The selected place stays distinct from the model markers. */}
        <Layer
          id="dot"
          type="circle"
          paint={{
            // Zoomed far out the dots are closer together, so they're drawn smaller to pile up less.
            'circle-radius': ['interpolate', ['linear'], ['zoom'], FAR, ['*', FAR_SCALE, RADIUS], NEAR, ['case', ['get', 'selected'], 21, RADIUS]],
            'circle-color': ['case', ['get', 'selected'], SELECTED, ['match', KIND, 'model', MODEL, BLACK]],
            'circle-stroke-color': WHITE,
            'circle-opacity': ['case', ['==', KIND, 'model'], 0, 1],
            'circle-stroke-opacity': ['case', ['==', KIND, 'model'], 0, 1],
            'circle-stroke-width': ['case', ['boolean', ['feature-state', 'hover'], false], 7, ['get', 'selected'], 3, 2],
          }}
        />
        {/* The cube markers carry their own labels. */}
        <Layer
          id="dot-count"
          type="symbol"
          layout={{
            'text-field': ['get', 'inside'],
            'text-font': ['Noto Sans Bold'],
            'text-size': 11,
            'symbol-sort-key': ['case', ['get', 'selected'], 0, 1],
            'text-padding': 5,
          }}
          paint={{ 'text-color': WHITE }}
        />
        <Layer
          id="dot-name"
          type="symbol"
          filter={selected ? ['any', ['==', ['get', 'uuid'], selected], ['>=', ['zoom'], 14]] : ['has', 'name']}
          layout={{
            'text-field': ['get', 'name'],
            'text-font': ['Noto Sans Bold'],
            'text-size': 13,
            'text-anchor': 'top',
            'text-offset': [0, 1.95],
            'text-allow-overlap': false,
            'text-max-width': 10,
            // Bigger areas keep their names when labels collide.
            'symbol-sort-key': ['case', ['get', 'selected'], -10000000, ['-', ['number', ['get', 'climbs'], 0]]],
          }}
          paint={{ 'text-color': BLACK, 'text-halo-color': WHITE, 'text-halo-width': 2 }}
        />
      </Source>
      {dots.filter((dot) => dot.hasModel).map((dot) => (
        <Marker key={dot.uuid} longitude={dot.location.lng} latitude={dot.location.lat}
          onClick={(event) => { event.originalEvent.stopPropagation(); onSelect(dot); }}>
          <button type="button" aria-label={dot.name + ', 3D wall'} aria-pressed={dot.uuid === selected}
            style={{ width: 56, height: 56, border: 0, padding: 0, background: 'transparent',
              cursor: 'pointer', display: 'grid', placeItems: 'center' }}>
            <span style={{ background: dot.uuid === selected ? SELECTED : MODEL, border: '2px solid white',
              borderRadius: 11, boxShadow: '0 2px 5px #17271d55', color: WHITE, font: 'bold 13px sans-serif',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3, width: 47, height: 36 }}>
              <svg width="17" height="19" viewBox="0 0 18 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M9 1 17 5.5V14.5L9 19 1 14.5V5.5ZM1 5.5 9 10 17 5.5M9 10V19" />
              </svg>3D
            </span>
          </button>
        </Marker>
      ))}
    </Map>
  );
}

function toGeoJson(dots: MapDot[], selected: Uuid | null) {
  return {
    type: 'FeatureCollection' as const,
    features: dots.map((d) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [d.location.lng, d.location.lat] },
      properties: {
        uuid: d.uuid,
        name: d.name,
        climbs: d.totalClimbs,
        kind: d.hasModel ? 'model' : d.isLeaf ? 'wall' : 'area',
        inside: d.hasModel ? '' : shortCount(d.totalClimbs),
        selected: d.uuid === selected,
      },
    })),
  };
}

function shortCount(n: number): string {
  return n < 1000 ? String(n) : `${(n / 1000).toFixed(n < 10000 ? 1 : 0)}k`;
}
