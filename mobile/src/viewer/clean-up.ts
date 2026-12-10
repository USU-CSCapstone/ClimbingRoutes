// The moderator's clean-up mode for the wall viewer: it rings the loose pieces
// of the mesh, shows the crop box with a ball on each side to drag, and paints
// red what a save would remove.
// Nothing here runs, and nothing is kept in memory, until the moderator's page
// turns the mode on; the phone wall page never does. The mesh itself is never
// changed: saving writes a new file (core/glb-trim.ts) from the same marks.
import * as THREE from 'three';
import type { MeshBVH } from 'three-mesh-bvh';

import {
  countRemoved,
  findPieces,
  flagVertices,
  IN_MARKED_PIECE,
  type MeshPart,
  type Slab,
  triangleRemoved,
} from '@/core/glb-trim';
import type { Uuid } from '@/core/types';
import { type CropHandles, createCropHandles, type HandleFace } from '@/viewer/crop-handles';
import {
  type CleanUpInfo,
  type CleanUpState,
  type CleanUpSummary,
  type CropDrag,
  type CropSide,
  type CropTrims,
  MAX_CROP_TRIM,
  type Vec3,
} from '@/viewer/types';

/** The red laid over rock that will go, and how strongly. */
const GONE_COLOR = 'vec3(0.886, 0.227, 0.18)';
const GONE_STRENGTH = '0.72';
/** A ring is this much wider than its piece, and never smaller than this on screen, in CSS pixels. */
const RING_ROOM = 1.6;
const RING_MIN = 30;
/** With cropping off, the box sits this far outside the model, so it removes nothing. */
const NO_CROP = 1e30;
/** While a side is dragged, the page hears of it at most this often, so it isn't flooded. */
const DRAG_REPORT_MS = 100;
/** After a drag, the dragged side is shown where it was let go until the page agrees, or for at most this long. */
const DRAG_SETTLE_MS = 500;
/** Each side: the box direction it's on (right, up, toward the camera), and whether it's the high end. */
const SIDES: { side: CropSide; label: string; axis: number; high: boolean }[] = [
  { side: 'left', label: 'Left', axis: 0, high: false },
  { side: 'right', label: 'Right', axis: 0, high: true },
  { side: 'bottom', label: 'Bottom', axis: 1, high: false },
  { side: 'top', label: 'Top', axis: 1, high: true },
  { side: 'back', label: 'Back', axis: 2, high: false },
  { side: 'front', label: 'Front', axis: 2, high: true },
];

export interface CleanUpHost {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  meshes: THREE.Mesh[];
  canvas: HTMLCanvasElement;
  /** Where the crop box's balls are laid: the canvas's parent. */
  overlay: HTMLElement;
  /** The canvas size in CSS pixels. */
  size: THREE.Vector2;
  /** Level direction from the wall toward the camera's starting place. */
  facing: THREE.Vector3;
  /** The mesh's typical triangle edge. */
  edge: number;
  /** Each route's draped line, as it is now. */
  lines(): { uuid: Uuid; line: THREE.Vector3[] }[];
  onReady(info: CleanUpInfo): void;
  onChange(summary: CleanUpSummary): void;
  onCropDrag(drag: CropDrag): void;
}

export interface CleanUp {
  set(state: CleanUpState): void;
  /** The loose piece under a tap at (x, y) on the canvas, or null. The raycaster is already aimed through it. */
  pieceAt(raycaster: THREE.Raycaster, x: number, y: number): number | null;
  /** Called before each frame is drawn. */
  frame(): void;
  dispose(): void;
}

/** Turns clean-up on. Returns null, after reporting why, for a model it can't work on. */
export function createCleanUp(host: CleanUpHost): CleanUp | null {
  const { scene, camera, meshes } = host;
  const refuse = (why: string) => {
    host.onReady({ pieces: [], total: 0, error: `This model can't be cleaned up here: ${why}.` });
    return null;
  };
  if (!meshes.length) return refuse('it has no mesh');
  // Pieces are joined by position across parts, which only makes sense if every part is placed the same way.
  const matrix = meshes[0].matrixWorld;
  const parts: MeshPart[] = [];
  for (const mesh of meshes) {
    const geometry: THREE.BufferGeometry = mesh.geometry;
    const position = geometry.attributes.position;
    if (!geometry.index || !(position instanceof THREE.BufferAttribute) || !(position.array instanceof Float32Array)) {
      return refuse('its geometry is stored in a way this tool does not read');
    }
    if (!mesh.matrixWorld.equals(matrix)) return refuse('its parts are placed separately');
    parts.push({ positions: position.array, index: geometry.index.array });
  }

  const pieces = findPieces(parts);
  const total = pieces.triangles.reduce((a, b) => a + b, 0);
  /** Loose piece `i` is piece `i + 1`: piece 0 is the wall. */
  const loose = pieces.triangles.length - 1;

  // The crop box stands level and faces the way the wall does. Each of its three directions becomes
  // a plane normal in the mesh's own coordinates, so the save step can use it on the file as it is.
  const up = new THREE.Vector3(0, 1, 0);
  const axes = [new THREE.Vector3().crossVectors(up, host.facing).normalize(), up, host.facing.clone().normalize()];
  const linear = new THREE.Matrix3().setFromMatrix4(matrix).transpose();
  const translation = new THREE.Vector3().setFromMatrixPosition(matrix);
  const normals = axes.map((axis) => axis.clone().applyMatrix3(linear));
  /** Added to a coordinate along a normal to get the distance along the box's direction in the scene. */
  const shifts = axes.map((axis) => axis.dot(translation));
  const lows = [Infinity, Infinity, Infinity];
  const highs = [-Infinity, -Infinity, -Infinity];

  // One pass over the vertices: the model's extent along each box direction, and each piece's bounds.
  const pieceBoxes = pieces.triangles.map(() => new THREE.Box3());
  const point = new THREE.Vector3();
  parts.forEach((part, p) => {
    const { positions } = part;
    const vertexPiece = pieces.vertexPiece[p];
    for (let v = 0, n = positions.length / 3; v < n; v++) {
      if (vertexPiece[v] < 0) continue;
      point.set(positions[3 * v], positions[3 * v + 1], positions[3 * v + 2]);
      for (let i = 0; i < 3; i++) {
        const d = normals[i].x * point.x + normals[i].y * point.y + normals[i].z * point.z;
        if (d < lows[i]) lows[i] = d;
        if (d > highs[i]) highs[i] = d;
      }
      pieceBoxes[vertexPiece[v]].expandByPoint(point);
    }
  });
  const scale = matrix.getMaxScaleOnAxis();

  function slabsFor(crop: CropTrims | null): Slab[] {
    if (!crop) return [];
    // [trim from the low side, trim from the high side] along right, up and toward the camera.
    const trims = [
      [crop.left, crop.right],
      [crop.bottom, crop.top],
      [crop.back, crop.front],
    ];
    return normals.map((normal, i) => {
      const length = highs[i] - lows[i];
      // An untrimmed side is moved well clear, so rounding can't clip the model's outermost vertices.
      return {
        normal: normal.toArray() as Vec3,
        min: trims[i][0] > 0 ? lows[i] + trims[i][0] * length : lows[i] - length,
        max: trims[i][1] > 0 ? highs[i] - trims[i][1] * length : highs[i] + length,
      };
    });
  }

  // The rock is drawn by a copy of each mesh's material that also paints the removed parts red.
  // The crop test runs in the shader, so dragging a slider doesn't touch the vertex data.
  const uniforms = {
    cleanNormal: { value: normals },
    cleanMin: { value: new THREE.Vector3().setScalar(-NO_CROP) },
    cleanMax: { value: new THREE.Vector3().setScalar(NO_CROP) },
  };
  const originals = meshes.map((mesh) => mesh.material);
  const marks = parts.map((part) => new THREE.BufferAttribute(new Uint8Array(part.positions.length / 3), 1));
  meshes.forEach((mesh, i) => {
    const material = (mesh.material as THREE.MeshBasicMaterial).clone();
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute float cleanMarked;\nuniform vec3 cleanNormal[3];\nvarying float vCleanMarked;\nvarying vec3 vCleanAt;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvCleanMarked = cleanMarked;\nvCleanAt = vec3(dot(cleanNormal[0], position), dot(cleanNormal[1], position), dot(cleanNormal[2], position));',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform vec3 cleanMin;\nuniform vec3 cleanMax;\nvarying float vCleanMarked;\nvarying vec3 vCleanAt;',
        )
        .replace(
          '#include <colorspace_fragment>',
          `#include <colorspace_fragment>\nif (vCleanMarked > 0.5 || any(lessThan(vCleanAt, cleanMin)) || any(greaterThan(vCleanAt, cleanMax))) gl_FragColor.rgb = mix(gl_FragColor.rgb, ${GONE_COLOR}, ${GONE_STRENGTH});`,
        );
    };
    // Keeps three.js from reusing the plain material's compiled shader for this one.
    material.customProgramCacheKey = () => 'clean-up';
    (mesh.geometry as THREE.BufferGeometry).setAttribute('cleanMarked', marks[i]);
    mesh.material = material;
  });

  // A dashed ring around each loose piece that isn't marked yet. Drawn over everything, so a piece
  // behind the wall can still be found.
  const ringTexture = makeRingTexture();
  const ringMaterial = new THREE.SpriteMaterial({ map: ringTexture, depthTest: false, depthWrite: false, transparent: true });
  const rings: { sprite: THREE.Sprite; radius: number }[] = [];
  // A big loose piece would get a ring wider than the wall. It's easy to see anyway, so its ring
  // stops at the wall's own width.
  const largest = pieceBoxes.length ? pieceBoxes[0].getSize(point).length() / 2 / RING_ROOM : 0;
  for (let i = 0; i < loose; i++) {
    const box = pieceBoxes[i + 1];
    const sprite = new THREE.Sprite(ringMaterial);
    box.getCenter(sprite.position).applyMatrix4(matrix);
    sprite.renderOrder = 10;
    scene.add(sprite);
    rings.push({ sprite, radius: Math.min(box.getSize(point).length() / 2, largest) * scale });
  }

  const boxGeometry = new THREE.BufferGeometry();
  boxGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24 * 3), 3));
  const boxMaterial = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthTest: false });
  const boxLines = new THREE.LineSegments(boxGeometry, boxMaterial);
  boxLines.frustumCulled = false;
  boxLines.renderOrder = 9;
  boxLines.visible = false;
  scene.add(boxLines);

  /** Moves the outline to the crop box, given as its low and high distance along each direction in the scene. */
  function placeBox(low: number[], high: number[]) {
    const corner = (x: number, y: number, z: number) =>
      new THREE.Vector3()
        .addScaledVector(axes[0], x ? high[0] : low[0])
        .addScaledVector(axes[1], y ? high[1] : low[1])
        .addScaledVector(axes[2], z ? high[2] : low[2]);
    const position = boxGeometry.attributes.position as THREE.BufferAttribute;
    let at = 0;
    for (let axis = 0; axis < 3; axis++) {
      // The four edges that run along this direction.
      for (const [s, t] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
        const ends = [0, 1].map((end) => {
          const bits = [s, t];
          bits.splice(axis, 0, end);
          return corner(bits[0], bits[1], bits[2]);
        });
        for (const end of ends) position.setXYZ(at++, end.x, end.y, end.z);
      }
    }
    position.needsUpdate = true;
  }

  /** The crop the page last sent. */
  let crop: CropTrims | null = null;
  /**
   * A side being dragged by its ball. It's shown where the pointer has it,
   * ahead of the page, which hears of it only a few times a second.
   */
  let held: { side: CropSide; trim: number; start: number; sent: number; endedAt: number | null } | null = null;
  let drags = 0;
  let lastReport = 0;
  let reportTimer: ReturnType<typeof setTimeout> | undefined;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;
  /** Made the first time the crop box is on. */
  let handles: CropHandles | null = null;

  /**
   * Shows the crop: the red where it cuts, the box's outline and its balls.
   * Only the shader's numbers change, so it's cheap enough for every pointer move.
   */
  function showCrop() {
    const shown = crop && held ? { ...crop, [held.side]: held.trim } : crop;
    if (!shown) {
      uniforms.cleanMin.value.setScalar(-NO_CROP);
      uniforms.cleanMax.value.setScalar(NO_CROP);
      boxLines.visible = false;
      handles?.place(null);
      return;
    }
    const slabs = slabsFor(shown);
    uniforms.cleanMin.value.set(slabs[0].min, slabs[1].min, slabs[2].min);
    uniforms.cleanMax.value.set(slabs[0].max, slabs[1].max, slabs[2].max);
    const lengths = lows.map((low, i) => highs[i] - low);
    const low = [lows[0] + shown.left * lengths[0], lows[1] + shown.bottom * lengths[1], lows[2] + shown.back * lengths[2]].map(
      (d, i) => d + shifts[i],
    );
    const high = [highs[0] - shown.right * lengths[0], highs[1] - shown.top * lengths[1], highs[2] - shown.front * lengths[2]].map(
      (d, i) => d + shifts[i],
    );
    placeBox(low, high);
    boxLines.visible = true;
    handles ??= createCropHandles({
      parent: host.overlay,
      canvas: host.canvas,
      camera,
      meshes,
      onStart: startDrag,
      onMove: moveDrag,
      onEnd: endDrag,
    });
    handles.place(facesFor(low, high));
  }

  /** The box's six faces, given as its low and high distance along each direction in the scene. */
  function facesFor(low: number[], high: number[]): HandleFace[] {
    const at = (c: number[]) =>
      new THREE.Vector3().addScaledVector(axes[0], c[0]).addScaledVector(axes[1], c[1]).addScaledVector(axes[2], c[2]);
    return SIDES.map(({ side, axis, high: end }) => {
      const [j, k] = [0, 1, 2].filter((i) => i !== axis);
      const corner = (a: boolean, b: boolean) => {
        const c = [0, 0, 0];
        c[axis] = end ? high[axis] : low[axis];
        c[j] = a ? high[j] : low[j];
        c[k] = b ? high[k] : low[k];
        return at(c);
      };
      const middle = [0, 1, 2].map((i) => (low[i] + high[i]) / 2);
      middle[axis] = end ? high[axis] : low[axis];
      return {
        side,
        centre: at(middle),
        corners: [corner(false, false), corner(true, false), corner(true, true), corner(false, true)],
        out: axes[axis].clone().multiplyScalar(end ? 1 : -1),
      };
    });
  }

  function dragLabel(side: CropSide, trim: number) {
    const percent = Math.round(trim * 100);
    return `${SIDES.find((s) => s.side === side)!.label} · ${percent ? `trim ${percent}%` : '0%'}`;
  }

  function startDrag(side: CropSide) {
    if (!crop) return;
    const trim = crop[side];
    drags++;
    clearTimeout(settleTimer);
    held = { side, trim, start: trim, sent: trim, endedAt: null };
    handles?.label(dragLabel(side, trim));
    host.onCropDrag({ side, trim, drag: drags, phase: 'start' });
  }

  function moveDrag(side: CropSide, outward: number) {
    if (!held || held.side !== side || held.endedAt != null) return;
    const { axis } = SIDES.find((s) => s.side === side)!;
    // Out of the box is less trimmed. In whole percent, as the sliders are, and never past their end.
    const trim = Math.min(MAX_CROP_TRIM, Math.max(0, Math.round((held.start - outward / (highs[axis] - lows[axis])) * 100) / 100));
    if (trim === held.trim) return;
    held.trim = trim;
    showCrop();
    handles?.label(dragLabel(side, trim));
    // Tells the page now, or once the wait since it last heard is up.
    clearTimeout(reportTimer);
    const wait = DRAG_REPORT_MS - (performance.now() - lastReport);
    if (wait <= 0) report('move');
    else reportTimer = setTimeout(() => report('move'), wait);
  }

  function endDrag(side: CropSide) {
    if (!held || held.side !== side || held.endedAt != null) return;
    clearTimeout(reportTimer);
    report('end');
    const ended = held;
    ended.endedAt = performance.now();
    // The page already has where it was let go, so it won't send it again: nothing to wait for.
    if (crop?.[side] === ended.trim) {
      held = null;
      return;
    }
    // Waits a moment for the page's answer, then shows what the page has, even if no answer came (as when it's saving).
    settleTimer = setTimeout(() => {
      if (held !== ended) return;
      held = null;
      showCrop();
    }, DRAG_SETTLE_MS);
  }

  function report(phase: 'move' | 'end') {
    if (!held || (phase === 'move' && held.trim === held.sent)) return;
    lastReport = performance.now();
    held.sent = held.trim;
    host.onCropDrag({ side: held.side, trim: held.trim, drag: drags, phase });
  }

  // The triangle under each sample of a route's line, found once per line: [mesh, a, b, c] per sample.
  const under = new Map<Uuid, { line: THREE.Vector3[]; triangles: Uint32Array }>();
  const inverse = matrix.clone().invert();
  function trianglesUnder(uuid: Uuid, line: THREE.Vector3[]): Uint32Array {
    const known = under.get(uuid);
    if (known?.line === line) return known.triangles;
    const found: number[] = [];
    const local = new THREE.Vector3();
    const target = { point: new THREE.Vector3(), distance: 0, faceIndex: 0 };
    // A sample over a hole in the mesh has no rock under it to lose.
    const reach = (host.edge * 3) / scale;
    for (const sample of line) {
      local.copy(sample).applyMatrix4(inverse);
      let best: { mesh: number; face: number; distance: number } | null = null;
      meshes.forEach((mesh, m) => {
        const tree = (mesh.geometry as THREE.BufferGeometry).boundsTree as MeshBVH | undefined;
        const hit = tree?.closestPointToPoint(local, target, 0, best?.distance ?? reach);
        if (hit && (!best || hit.distance < best.distance)) best = { mesh: m, face: hit.faceIndex, distance: hit.distance };
      });
      if (!best) continue;
      const { mesh, face } = best as { mesh: number; face: number };
      const index = parts[mesh].index;
      found.push(mesh, index[3 * face], index[3 * face + 1], index[3 * face + 2]);
    }
    const triangles = Uint32Array.from(found);
    under.set(uuid, { line, triangles });
    return triangles;
  }

  let markedPieces = new Uint8Array(pieces.triangles.length);

  function set(state: CleanUpState) {
    markedPieces = new Uint8Array(pieces.triangles.length);
    for (const i of state.marked) if (i >= 0 && i < loose) markedPieces[i + 1] = 1;
    const slabs = slabsFor(state.crop);
    const flags = parts.map((part, p) => flagVertices(part, pieces.vertexPiece[p], markedPieces, slabs));

    flags.forEach((f, p) => {
      const array = marks[p].array;
      for (let v = 0; v < array.length; v++) array[v] = f[v] & IN_MARKED_PIECE;
      marks[p].needsUpdate = true;
    });
    rings.forEach((ring, i) => (ring.sprite.visible = !markedPieces[i + 1]));
    crop = state.crop;
    // A side just let go stays where it was dropped until the page's answer catches up, so it doesn't jump back.
    if (held && (!crop || (held.endedAt != null && crop[held.side] === held.trim))) {
      held = null;
      clearTimeout(settleTimer);
    }
    showCrop();

    let removed = 0;
    parts.forEach((part, p) => (removed += countRemoved(part.index, flags[p])));
    const crossed: Uuid[] = [];
    if (removed) {
      for (const { uuid, line } of host.lines()) {
        const t = trianglesUnder(uuid, line);
        for (let i = 0; i < t.length; i += 4) {
          const f = flags[t[i]];
          if (triangleRemoved(f[t[i + 1]], f[t[i + 2]], f[t[i + 3]])) {
            crossed.push(uuid);
            break;
          }
        }
      }
    }
    host.onChange({
      state,
      removed,
      total,
      crossed,
      edit: { seeds: state.marked.filter((i) => i >= 0 && i < loose).map((i) => pieces.seeds[i + 1]), slabs },
    });
  }

  /** How much of the scene one CSS pixel covers at a point, as the camera sees it now. */
  const projected = new THREE.Vector3();
  function unitsPerPixel(at: THREE.Vector3) {
    const depth = projected.copy(at).applyMatrix4(camera.matrixWorldInverse).z;
    return (2 * Math.max(-depth, camera.near) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / host.size.y;
  }

  host.onReady({ pieces: pieces.triangles.slice(1), total, error: null });

  return {
    set,
    pieceAt(raycaster, x, y) {
      const hit = raycaster.intersectObjects(meshes, false)[0];
      if (hit?.face) {
        const piece = pieces.vertexPiece[meshes.indexOf(hit.object as THREE.Mesh)]?.[hit.face.a] ?? 0;
        if (piece > 0) return piece - 1;
      }
      // Small pieces are hard to hit, so anywhere inside a piece's ring counts too. The nearest centre wins.
      let best: number | null = null;
      let bestDistance = Infinity;
      rings.forEach((ring, i) => {
        projected.copy(ring.sprite.position).project(camera);
        if (projected.z > 1) return;
        const distance = Math.hypot(((projected.x + 1) / 2) * host.size.x - x, ((1 - projected.y) / 2) * host.size.y - y);
        const reach = ring.sprite.scale.x / 2 / unitsPerPixel(ring.sprite.position);
        if (distance <= reach && distance < bestDistance) {
          best = i;
          bestDistance = distance;
        }
      });
      return best;
    },
    frame() {
      // Rings keep a size that can be seen and clicked however far out the camera is.
      for (const ring of rings) {
        const width = Math.max(ring.radius * 2 * RING_ROOM, RING_MIN * unitsPerPixel(ring.sprite.position));
        ring.sprite.scale.set(width, width, 1);
      }
      handles?.frame();
    },
    dispose() {
      meshes.forEach((mesh, i) => {
        (mesh.material as THREE.Material).dispose();
        mesh.material = originals[i];
        // three.js frees a buffer on the GPU only for attributes still on the geometry when it's
        // disposed, so dispose first. The rest of the mesh uploads again on the next frame.
        const geometry = mesh.geometry as THREE.BufferGeometry;
        geometry.dispose();
        geometry.deleteAttribute('cleanMarked');
      });
      for (const ring of rings) scene.remove(ring.sprite);
      scene.remove(boxLines);
      ringMaterial.dispose();
      ringTexture.dispose();
      boxGeometry.dispose();
      boxMaterial.dispose();
      clearTimeout(reportTimer);
      clearTimeout(settleTimer);
      handles?.dispose();
      under.clear();
    },
  };
}

/** A dashed white ring with a faint dark edge, so it reads on pale rock too. */
function makeRingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.setLineDash([12, 10]);
  for (const [color, width] of [['rgba(0, 0, 0, 0.45)', 7], ['rgba(255, 255, 255, 0.9)', 4]] as const) {
    g.beginPath();
    g.arc(64, 64, 58, 0, Math.PI * 2);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  return new THREE.CanvasTexture(c);
}
