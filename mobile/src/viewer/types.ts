// Public types for the wall viewer. Everything here is plain data so it can
// cross the bridge between native screens and the DOM component.
import type { CleanUpEdit } from '@/core/glb-trim';
import type { Grade, Uuid } from '@/core/types';

/** A point or direction in model units, as [x, y, z]. */
export type Vec3 = [number, number, number];

export interface ViewerRoute {
  /** OpenBeta climb uuid. */
  uuid: Uuid;
  name: string;
  grade: Grade | null;
  /** Points the author placed on the rock, from the start upward. */
  points: Vec3[];
  /** Surface normal at each point, pointing out of the rock. */
  normals: Vec3[];
  /** CSS color. Defaults to a palette color picked by the route's place in the list. */
  color?: string;
  /** Defaults to true. */
  visible?: boolean;
  /** Drawn faded, like a route outside the filters. Not faded while highlighted. */
  dimmed?: boolean;
}

export interface ModelInfo {
  triangles: number;
  vertices: number;
  /** Size of each texture in pixels, like "8192×8192". */
  textures: string[];
  /** Download size, when the server sends a Content-Length. */
  bytes: number | null;
  /** Download plus parse time. */
  loadMs: number;
  /** Bounding box in model units. Models are not scaled to meters yet. */
  size: Vec3;
  /** Share of triangles that belong to the captured face of the wall, from 0 to 1. */
  capturedFace: number;
  /** Largest texture the GPU accepts, in pixels. */
  maxTextureSize: number;
}

/** A point on the model's surface. */
export interface SurfaceHit {
  point: Vec3;
  /** Points out of the rock, toward the camera. */
  normal: Vec3;
}

/** How a route's line was laid over the surface. */
export interface DrapeStats {
  /** Length of the draped line in model units. */
  length: number;
  /** Surface samples along the line. */
  samples: number;
  /** Samples where the line crossed a hole in the mesh. */
  misses: number;
  /** Height of the line above the surface. */
  offset: number;
  /**
   * How far a straight segment between placed points would be from the
   * surface at each sample: positive is sunk into the rock, negative is
   * floating. NaN (null after crossing the DOM bridge) over holes.
   */
  deviations: number[];
}

/** Space the page's own controls cover at each edge, in CSS pixels. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** How much the crop box trims off each side, as a share of the model's size there, from 0 to under 0.5. */
export interface CropTrims {
  left: number;
  right: number;
  bottom: number;
  top: number;
  front: number;
  back: number;
}

export type CropSide = keyof CropTrims;

/** The most the crop box trims off one side. Under a half, so two opposite sides can never meet. */
export const MAX_CROP_TRIM = 0.45;

/**
 * A side of the crop box being dragged by its ball in the viewer. Sent when
 * the drag starts, a few times a second while it moves, and when it ends.
 */
export interface CropDrag {
  side: CropSide;
  /** Where the side is now, in whole percent as a share, like 0.24. */
  trim: number;
  /** Counts up with each drag, so each drag can be its own Undo step. */
  drag: number;
  phase: 'start' | 'move' | 'end';
}

/** What the moderator has marked for removal while cleaning up a model. */
export interface CleanUpState {
  /** Marked loose pieces, as their place in `CleanUpInfo.pieces`. */
  marked: number[];
  /** Null while the crop box is off. */
  crop: CropTrims | null;
}

/** What clean-up found in the model when it was turned on. */
export interface CleanUpInfo {
  /** Triangles in each piece that isn't joined to the wall, biggest first. */
  pieces: number[];
  /** Triangles in the whole model. */
  total: number;
  /** Why this model can't be cleaned up, or null. */
  error: string | null;
}

/** What a clean-up state would remove, worked out by the viewer after each change. */
export interface CleanUpSummary {
  /** The state this was worked out for, so a late answer isn't taken for the current one. */
  state: CleanUpState;
  removed: number;
  total: number;
  /** Routes whose line runs over rock that would go. */
  crossed: Uuid[];
  /** The same removal as plain data, for saving the trimmed file. */
  edit: CleanUpEdit;
}

/** Where a model file is kept on the device. */
export interface ModelCacheKey {
  /** Unique per version, like "<wall uuid>/v1.glb". */
  key: string;
  /** Copies in the same group are replaced when a new one is saved, like the wall uuid. */
  group: string;
}

export interface ViewerOptions {
  /** URL of the wall's GLB. */
  model: string;
  /** Keep the file on the device under this key, and load it from there next time. */
  cache?: ModelCacheKey;
  /** Download the model even if this version is remembered as one that won't open: someone asked to try again. */
  retry?: boolean;
  /** Routes and the whole wall are framed in the area these leave uncovered. */
  insets?: Insets;
  routes?: ViewerRoute[];
  /** Keep the camera in front of the wall. Defaults to true. */
  frontArc?: boolean;
  /** Dim the other routes while one is highlighted. Defaults to true. */
  dimOthers?: boolean;
  /** CSS color behind the model. */
  background?: string;
  onProgress?: (fraction: number) => void;
  onLoad?: (info: ModelInfo) => void;
  onError?: (error: Error) => void;
  /** A tap landed on a route's line or label. */
  onRouteTap?: (uuid: Uuid) => void;
  /** A tap on the model or background missed every route. */
  onEmptyTap?: () => void;
  /** Every tap on the model, with the surface under it, or null if it missed the wall. */
  onSurfaceTap?: (hit: SurfaceHit | null) => void;
  /** Frame rate, reported twice a second. */
  onFps?: (fps: number) => void;
  /** Clean-up was turned on and has looked the model over. */
  onCleanUpReady?: (info: CleanUpInfo) => void;
  /** During clean-up, a tap landed on a loose piece. */
  onPieceTap?: (piece: number) => void;
  onCleanUpChange?: (summary: CleanUpSummary) => void;
  /** During clean-up, a side of the crop box is being dragged by its ball. */
  onCropDrag?: (drag: CropDrag) => void;
}

export interface Viewer {
  /** Replaces the routes. Lines whose points haven't changed are not draped again. */
  setRoutes(routes: ViewerRoute[]): void;
  /** Thickens one route's line and, unless dimOthers is off, dims the rest. Null shows them all evenly. */
  highlight(uuid: Uuid | null): void;
  setFrontArc(on: boolean): void;
  /** Frames later camera moves around the page's controls. Doesn't move the camera itself. */
  setInsets(insets: Insets): void;
  /**
   * Moves the camera to an angle from straight in front of the wall, framing
   * the highlighted route or, with none, the whole wall.
   */
  setView(azimuthDeg: number, elevationDeg: number): void;
  /**
   * Flies the camera to frame a route from straight in front, or with null
   * the whole wall. Waits for the model and the route's line if they haven't
   * loaded yet. Dragging or zooming stops the flight.
   */
  focus(uuid: Uuid | null): void;
  /**
   * Extra marks on the highlighted route for drawing it: a dot on each placed
   * point, and the straight segments between them as a dashed line.
   */
  setOverlays(overlays: { points?: boolean; straight?: boolean }): void;
  routeStats(uuid: Uuid): DrapeStats | null;
  /**
   * Turns the moderator's clean-up on with a state, or off with null. While on,
   * loose pieces are ringed, rock to be removed is red, taps pick pieces
   * instead of routes, and the camera can go all the way round. Nothing is
   * built or kept for it until it is first turned on.
   */
  setCleanUp(state: CleanUpState | null): void;
  /** Stops rendering and loading, and frees the GPU memory. */
  dispose(): void;
}
