// The crop box's six balls, one at the centre of each face, for dragging
// that side in or out. They're page elements over the canvas rather than
// shapes in the scene, so a press on one never reaches the canvas: the camera
// holds still while a ball is held, and the press isn't taken for a tap.
// Clean-up (clean-up.ts) makes them the first time the crop box is turned on.
import * as THREE from 'three';

import type { CropSide } from '@/viewer/types';

/** Like the panel's slider thumbs. The model is dark in both themes, so the colors are fixed. */
const ACCENT = '#0B57D0';
const ACCENT_LIGHT = '#8AB4F8';
/** The ball is drawn this wide, and takes presses over this much, in CSS pixels. */
const BALL = 16;
const HIT = 32;
/** The arrows sit this far apart, either side of a held ball. */
const ARROWS_SPAN = 80;
/** When a side points almost straight at the camera, moving the pointer along it can't be read... */
const HEAD_ON = 0.97;
const SVG = 'http://www.w3.org/2000/svg';

/** One face of the crop box, in the scene. */
export interface HandleFace {
  side: CropSide;
  centre: THREE.Vector3;
  /** In order around the face. */
  corners: THREE.Vector3[];
  /** Points out of the box. Length 1. */
  out: THREE.Vector3;
}

export interface CropHandlesHost {
  /** What the balls are laid over: the canvas's parent, the same size as the canvas. */
  parent: HTMLElement;
  canvas: HTMLCanvasElement;
  camera: THREE.PerspectiveCamera;
  meshes: THREE.Mesh[];
  onStart(side: CropSide): void;
  /** How far the ball has been dragged out of the box since the drag began, in scene units. Negative is in. */
  onMove(side: CropSide, outward: number): void;
  onEnd(side: CropSide): void;
}

export interface CropHandles {
  /** Moves the balls to the box's faces, or hides them with null. */
  place(faces: HandleFace[] | null): void;
  /** The words beside the ball being dragged, like "Bottom · trim 24%". */
  label(text: string): void;
  /** Called before each frame is drawn. */
  frame(): void;
  dispose(): void;
}

interface Ball {
  hit: HTMLDivElement;
  ball: HTMLDivElement;
  arrows: HTMLDivElement;
  /** On screen, in CSS pixels from the canvas's top left. Null while it can't be seen. */
  at: { x: number; y: number } | null;
  behind: boolean;
}

interface Drag {
  side: CropSide;
  pointer: number;
  centre: THREE.Vector3;
  out: THREE.Vector3;
  /** Where along `out` the pointer was when the drag began. */
  start: number;
  /** For a side that points at the camera: the pointer's height when the drag began, and scene units per pixel. */
  headOn: { y: number; perPixel: number; away: number } | null;
}

export function createCropHandles(host: CropHandlesHost): CropHandles {
  const { camera, canvas } = host;
  const raycaster = new THREE.Raycaster();
  raycaster.firstHitOnly = true;

  const layer = document.createElement('div');
  Object.assign(layer.style, { position: 'absolute', inset: '0', pointerEvents: 'none', overflow: 'hidden' });
  // The face under a hovered or held ball, filled pale blue with a blue edge.
  const svg = document.createElementNS(SVG, 'svg');
  Object.assign(svg.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%' });
  const face = document.createElementNS(SVG, 'polygon');
  face.setAttribute('stroke', ACCENT_LIGHT);
  face.setAttribute('stroke-width', '2.5');
  face.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(face);
  const tag = document.createElement('div');
  Object.assign(tag.style, {
    position: 'absolute',
    left: '0',
    top: '0',
    height: '36px',
    padding: '0 14px',
    borderRadius: '18px',
    background: 'rgba(15, 16, 19, 0.85)',
    color: '#fff',
    font: '600 15px/36px system-ui, sans-serif',
    whiteSpace: 'nowrap',
    display: 'none',
  });
  layer.append(svg);

  let faces: HandleFace[] | null = null;
  let hovered: CropSide | null = null;
  let drag: Drag | null = null;

  const balls = new Map<CropSide, Ball>();
  for (const side of ['left', 'right', 'bottom', 'top', 'front', 'back'] as CropSide[]) {
    const hit = document.createElement('div');
    Object.assign(hit.style, {
      position: 'absolute',
      left: '0',
      top: '0',
      width: `${HIT}px`,
      height: `${HIT}px`,
      margin: `${-HIT / 2}px 0 0 ${-HIT / 2}px`,
      display: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      pointerEvents: 'auto',
      cursor: 'grab',
      touchAction: 'none',
    });
    const arrows = document.createElement('div');
    Object.assign(arrows.style, {
      position: 'absolute',
      left: '50%',
      top: '50%',
      width: '14px',
      height: `${ARROWS_SPAN}px`,
      margin: `${-ARROWS_SPAN / 2}px 0 0 -7px`,
      display: 'none',
      flexDirection: 'column',
      justifyContent: 'space-between',
      pointerEvents: 'none',
      opacity: '0.9',
    });
    arrows.append(triangle(true), triangle(false));
    const ball = document.createElement('div');
    Object.assign(ball.style, {
      width: `${BALL}px`,
      height: `${BALL}px`,
      boxSizing: 'border-box',
      borderRadius: '50%',
      transition: 'transform 0.12s, opacity 0.12s',
    });
    hit.append(arrows, ball);
    layer.appendChild(hit);
    balls.set(side, { hit, ball, arrows, at: null, behind: false });

    hit.addEventListener('pointerenter', () => {
      if (!drag) hovered = side;
    });
    hit.addEventListener('pointerleave', () => {
      if (!drag && hovered === side) hovered = null;
    });
    hit.addEventListener('pointerdown', (e) => {
      const f = faces?.find((x) => x.side === side);
      if (drag || !f || e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      hit.setPointerCapture(e.pointerId);
      drag = begin(f, e);
      hovered = side;
      host.onStart(side);
    });
    hit.addEventListener('pointermove', (e) => {
      if (drag?.side !== side || drag.pointer !== e.pointerId) return;
      host.onMove(side, along(drag, e.clientX, e.clientY) - drag.start);
    });
    const end = (e: PointerEvent) => {
      if (drag?.side !== side || drag.pointer !== e.pointerId) return;
      drag = null;
      // Still over the ball once let go, it stays lit.
      const under = document.elementFromPoint(e.clientX, e.clientY);
      hovered = under && hit.contains(under) ? side : null;
      host.onEnd(side);
    };
    hit.addEventListener('pointerup', end);
    hit.addEventListener('pointercancel', end);
    hit.addEventListener('lostpointercapture', end);
  }
  layer.appendChild(tag);
  host.parent.appendChild(layer);

  /** Aims the raycaster through a place on the screen. */
  function aim(clientX: number, clientY: number) {
    const rect = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1),
      camera,
    );
    return raycaster.ray;
  }

  function begin(f: HandleFace, e: PointerEvent): Drag {
    const ray = aim(e.clientX, e.clientY);
    const facing = f.out.dot(ray.direction);
    let headOn: Drag['headOn'] = null;
    if (Math.abs(facing) > HEAD_ON) {
      // Seen end on, the side can't follow the pointer, so dragging up pushes it away from the camera.
      const depth = f.centre.clone().applyMatrix4(camera.matrixWorldInverse).z;
      const perPixel = (2 * Math.max(-depth, camera.near) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / canvas.clientHeight;
      headOn = { y: e.clientY, perPixel, away: Math.sign(facing) };
    }
    const started: Drag = { side: f.side, pointer: e.pointerId, centre: f.centre.clone(), out: f.out.clone(), start: 0, headOn };
    started.start = along(started, e.clientX, e.clientY);
    return started;
  }

  /** Where along the side's line, out from where its centre was when the drag began, the pointer is closest to. */
  function along(d: Drag, clientX: number, clientY: number): number {
    if (d.headOn) return (d.headOn.y - clientY) * d.headOn.perPixel * d.headOn.away;
    const ray = aim(clientX, clientY);
    const b = d.out.dot(ray.direction);
    const w = d.centre.clone().sub(ray.origin);
    const denominator = 1 - b * b;
    if (denominator < 1e-6) return d.start;
    return (b * w.dot(ray.direction) - d.out.dot(w)) / denominator;
  }

  const projected = new THREE.Vector3();
  /** A point's place on the screen in CSS pixels, or null when it's behind the camera. */
  function onScreen(point: THREE.Vector3): { x: number; y: number } | null {
    projected.copy(point).project(camera);
    if (projected.z > 1 || projected.z < -1) return null;
    return { x: ((projected.x + 1) / 2) * canvas.clientWidth, y: ((1 - projected.y) / 2) * canvas.clientHeight };
  }

  const toPoint = new THREE.Vector3();
  /** Rock between the camera and the point. */
  function hidden(point: THREE.Vector3): boolean {
    toPoint.copy(point).sub(camera.position);
    const distance = toPoint.length();
    raycaster.set(camera.position, toPoint.normalize());
    raycaster.far = distance * 0.995;
    const hit = raycaster.intersectObjects(host.meshes, false).length > 0;
    raycaster.far = Infinity;
    return hit;
  }

  function frame() {
    const lit = drag?.side ?? hovered;
    for (const [side, b] of balls) {
      const f = faces?.find((x) => x.side === side);
      b.at = f ? onScreen(f.centre) : null;
      if (!f || !b.at) {
        b.hit.style.display = 'none';
        continue;
      }
      b.hit.style.display = 'flex';
      b.hit.style.transform = `translate(${b.at.x}px, ${b.at.y}px)`;
      b.behind = side !== lit && hidden(f.centre);
      // Straight on, the front and back balls meet: the one in view, or the one lit, takes the press.
      b.hit.style.zIndex = side === lit ? '2' : b.behind ? '0' : '1';
      paint(b, side === lit ? (drag ? 'drag' : 'hover') : 'rest');
      if (drag?.side === side) {
        // The arrows point the way the side moves on screen.
        const ahead = onScreen(f.centre.clone().addScaledVector(f.out, camera.position.distanceTo(f.centre) * 0.1));
        const dx = ahead ? ahead.x - b.at.x : 0;
        const dy = ahead ? ahead.y - b.at.y : 0;
        const angle = Math.hypot(dx, dy) < 1 ? 0 : (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        b.arrows.style.transform = `rotate(${angle}deg)`;
      }
    }

    const active = lit ? faces?.find((x) => x.side === lit) : undefined;
    const corners = active ? active.corners.map(onScreen) : [];
    if (active && corners.every((c) => c)) {
      face.setAttribute('points', corners.map((c) => `${c!.x},${c!.y}`).join(' '));
      face.setAttribute('fill', `rgba(138, 180, 248, ${drag ? 0.32 : 0.2})`);
      svg.style.display = 'block';
    } else {
      svg.style.display = 'none';
    }

    const at = drag ? balls.get(drag.side)?.at : null;
    if (at && tag.textContent) {
      tag.style.display = 'block';
      tag.style.transform = `translate(${at.x + 30}px, ${at.y - 18}px)`;
    } else {
      tag.style.display = 'none';
    }
    canvas.style.cursor = drag ? 'grabbing' : '';
  }

  return {
    place(next) {
      faces = next;
      if (!next) {
        drag = null;
        hovered = null;
      }
      layer.style.display = next ? 'block' : 'none';
    },
    label(text) {
      tag.textContent = text;
    },
    frame,
    dispose() {
      canvas.style.cursor = '';
      layer.remove();
    },
  };
}

/** Resting: white with the accent ring, smaller and faint behind rock. Hovered: bigger, with a halo. Held: filled blue. */
function paint(b: Ball, state: 'rest' | 'hover' | 'drag') {
  const s = b.ball.style;
  s.background = state === 'drag' ? ACCENT : '#fff';
  s.border = state === 'drag' ? '2px solid #fff' : `2px solid ${ACCENT}`;
  s.boxShadow =
    state === 'drag'
      ? '0 0 0 5px rgba(138, 180, 248, 0.25)'
      : state === 'hover'
        ? '0 0 0 5px rgba(255, 255, 255, 0.18)'
        : '0 1px 2px rgba(0, 0, 0, 0.6)';
  s.transform = `scale(${state === 'drag' ? 1.5 : state === 'hover' ? 1.375 : b.behind ? 0.75 : 1})`;
  s.opacity = state === 'rest' && b.behind ? '0.55' : '1';
  b.hit.style.cursor = state === 'drag' ? 'grabbing' : 'grab';
  b.arrows.style.display = state === 'drag' ? 'flex' : 'none';
}

/** A small white arrowhead, pointing up or down. */
function triangle(up: boolean): HTMLDivElement {
  const t = document.createElement('div');
  Object.assign(t.style, {
    width: '0',
    height: '0',
    borderLeft: '7px solid transparent',
    borderRight: '7px solid transparent',
    [up ? 'borderBottom' : 'borderTop']: '9px solid #fff',
  });
  return t;
}
