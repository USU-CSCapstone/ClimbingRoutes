// Only the small Home model uses this format. The full viewer still reads published GLBs.
import {
  BufferAttribute, BufferGeometry, DoubleSide, Mesh, PerspectiveCamera, Scene, ShaderMaterial,
  Texture, Vector3, WebGLRenderer,
} from 'three';

interface Part {
  v: string;
  i: string;
  img: string;
}

interface Preview {
  meshes: Part[];
  routes: { name: string; grade: string; n: number; path: [number, number, number][] }[];
}

const preview: Preview = require('@/assets/models/date-wall-preview.json');

function bytes(base64: string) {
  const data = atob(base64);
  return Uint8Array.from(data, (c) => c.charCodeAt(0));
}

function rock(part: Part, image: HTMLImageElement) {
  // Signed XYZ in 1/250 model units and normalized unsigned UVs share a ten-byte stride.
  const data = new DataView(bytes(part.v).buffer);
  const position = new Float32Array(data.byteLength / 10 * 3);
  const uv = new Uint16Array(data.byteLength / 10 * 2);
  for (let i = 0; i < data.byteLength / 10; i++) {
    for (let j = 0; j < 3; j++) position[i * 3 + j] = data.getInt16(i * 10 + j * 2, true) / 250;
    for (let j = 0; j < 2; j++) uv[i * 2 + j] = data.getUint16(i * 10 + 6 + j * 2, true);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('uv', new BufferAttribute(uv, 2, true));
  geometry.setIndex(new BufferAttribute(new Uint16Array(bytes(part.i).buffer), 1));

  const picture = new Texture(image);
  picture.flipY = false;
  picture.needsUpdate = true;
  // Fade the ragged edges of the scan in model space so the cut stays put while turning.
  const material = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { picture: { value: picture } },
    vertexShader: `
      varying vec2 tex;
      varying vec3 point;
      void main() {
        tex = uv;
        point = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 tex;
      varying vec3 point;
      uniform sampler2D picture;
      void main() {
        vec3 c = texture2D(picture, tex).rgb;
        c = clamp((c - .43) * 1.11 + vec3(.455, .444, .426), 0., 1.);
        float x = point.x + .167 * (point.y - 20.);
        float a = smoothstep(-25., -19.6, x) * (1. - smoothstep(6., 19., x));
        a *= smoothstep(-1., 5., point.y) * (1. - smoothstep(35.7, 41.4, point.y));
        a *= smoothstep(-44., -25., point.z) * (1. - smoothstep(8.2, 14.5, point.z));
        gl_FragColor = vec4(c * a, a);
      }`,
  });
  return { mesh: new Mesh(geometry, material), dispose() { geometry.dispose(); material.dispose(); picture.dispose(); } };
}

const whole = [-0.12, 0.35, 48.7, -12.6, 20.6, -6.8];
const views = [
  [-0.23, 0.30, 46, -18.6, 20.3, -6],
  [0.19, 0.40, 47.8, -13.6, 21, -5.6],
  [-0.18, 0.29, 34.5, -6.1, 17.5, -3.9],
];
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));

export async function loadPictures() {
  return Promise.all(preview.meshes.map(async ({ img }) => {
    const picture = new Image();
    picture.src = img;
    await picture.decode();
    return picture;
  }));
}

export function mountPreview(host: HTMLDivElement, pictures: HTMLImageElement[]) {
  const canvas = host.querySelector('canvas')!;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  const scene = new Scene();
  const parts = preview.meshes.map((part, i) => rock(part, pictures[i]));
  parts.forEach(({ mesh }) => scene.add(mesh));
  const camera = new PerspectiveCamera(360 / Math.PI * Math.atan(1 / 2.62), 1, 1, 250);
  const lines = preview.routes.map((route, i) => ({
    points: route.path.map((xyz) => new Vector3(...xyz)),
    paths: host.querySelectorAll('g')[i].querySelectorAll('polyline'),
    end: host.querySelectorAll('circle')[i],
    tag: host.querySelectorAll('button')[i],
  }));
  let frame = 0;
  let current = whole;
  let intro = true;
  let drag: number[] | null = null;
  const point = new Vector3();

  function draw(pose: number[], progress = 1) {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    current = pose;
    const [yaw, tilt, span, x, y, z] = pose;
    const distance = span * 1.31 * Math.max(1, 0.71 * h / w);
    camera.position.setFromSphericalCoords(distance, Math.PI / 2 - tilt, yaw).add(point.set(x, y, z));
    camera.lookAt(x, y, z);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);

    const tags: number[][] = [];
    lines.forEach(({ points, paths, end, tag }, i) => {
      const t = clamp(progress * 1.28 - i * 0.135, 0, 1);
      const count = Math.round((points.length - 1) * t) + 1;
      const coords = points.slice(0, count).map((p) => {
        point.copy(p).project(camera);
        return [(1 + point.x) * w / 2, (1 - point.y) * h / 2];
      });
      const path = coords.map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' ');
      paths.forEach((line) => line.setAttribute('points', path));
      end.setAttribute('cx', String(coords[count - 1][0]));
      end.setAttribute('cy', String(coords[count - 1][1]));
      const anchor = coords[Math.round(points.length * [0.14, 0.36, 0.24][i])];
      tag.style.visibility = anchor ? 'visible' : 'hidden';
      if (!anchor) return;
      const left = clamp(anchor[0], 22, w - 22);
      let top = clamp(anchor[1], 22, h - 22);
      for (const [px, py] of tags) {
        if (Math.abs(px - left) < 40 && Math.abs(py - top) < 38) top = py > 60 ? py - 38 : py + 38;
      }
      tags.push([left, top]);
      tag.style.transform = 'translate(' + left + 'px,' + top + 'px) translate(-50%, -50%)';
    });
  }

  // Request frames only for the entrance, a selection or direct manipulation.
  function aim(index: number, reduced: boolean) {
    cancelAnimationFrame(frame);
    const target = views[index] ? mix(whole, views[index], 0.69) : whole;
    const from = intro ? target.map((v, i) => v + ([-0.265, -0.075, 4][i] ?? 0)) : current;
    const entering = intro;
    intro = false;
    const start = performance.now();
    function step(now: number) {
      const t = reduced ? 1 : clamp((now - start) / (entering ? 2100 : 550), 0, 1);
      draw(mix(from, target, t * t * (3 - 2 * t)), entering ? Math.min(1, t * 1.23) : 1);
      if (t < 1) frame = requestAnimationFrame(step);
    }
    step(start);
  }

  function turn(yaw: number, tilt: number) {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => draw([clamp(yaw, -0.64, 0.52), clamp(tilt, 0.09, 0.63), ...current.slice(2)]));
  }
  host.onpointerdown = (event) => {
    if (event.button !== 0 || (event.target as Element).closest('button')) return;
    cancelAnimationFrame(frame);
    drag = [event.clientX, event.clientY, current[0], current[1]];
    host.setPointerCapture(event.pointerId);
  };
  host.onpointermove = (event) => {
    if (drag) turn(drag[2] + (drag[0] - event.clientX) * 0.0035, drag[3] + (event.clientY - drag[1]) * 0.0025);
  };
  host.onlostpointercapture = () => { drag = null; };
  host.onkeydown = (event) => {
    if (!event.key.startsWith('Arrow')) return;
    event.preventDefault();
    turn(current[0] + (event.key === 'ArrowRight' ? 0.1 : event.key === 'ArrowLeft' ? -0.1 : 0),
      current[1] + (event.key === 'ArrowDown' ? 0.09 : event.key === 'ArrowUp' ? -0.09 : 0));
  };
  const resize = () => {
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    draw(current);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  return { aim, dispose() {
    cancelAnimationFrame(frame);
    observer.disconnect();
    host.onpointerdown = host.onpointermove = host.onlostpointercapture = host.onkeydown = null;
    parts.forEach((part) => part.dispose());
    renderer.dispose();
  } };
}
