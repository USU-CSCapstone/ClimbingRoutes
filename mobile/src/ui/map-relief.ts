// MapLibre's DOM tile loader. Shade the public Terrarium heights in the same
// muted relief as the guide thumbnails. Roads and pins stay on top.
import maplibregl from 'maplibre-gl';

const SIZE = 256;
const TERRAIN = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';

function draw(pixels: Uint8ClampedArray, zoom: number, row: number) {
  // Terrarium stores metres in the first two channels and fractions in blue.
  const heights = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < heights.length; i++) {
    const p = i * 4;
    heights[i] = pixels[p] * 256 + pixels[p + 1] + pixels[p + 2] / 256 - 32768;
  }
  const latitude = Math.atan(Math.sinh(Math.PI * (1 - 2 * (row + 0.5) / 2 ** zoom)));
  const metres = 40075017 * Math.cos(latitude) / (SIZE * 2 ** zoom);
  // At state scale keep the shading but drop contours that would alias.
  const step = zoom >= 13 ? 25 : zoom >= 11 ? 100 : 250;
  const gain = Math.max(1, 2 ** ((12 - zoom) / 3));
  for (let i = 0; i < heights.length; i++) {
    const x = i % SIZE;
    const left = x === 0 ? i : i - 1;
    const right = x === SIZE - 1 ? i : i + 1;
    const top = i < SIZE ? i : i - SIZE;
    const bottom = i >= heights.length - SIZE ? i : i + SIZE;
    const dx = (heights[right] - heights[left]) / (right - left);
    const dy = (heights[bottom] - heights[top]) * SIZE / (bottom - top);
    const slope = Math.hypot(dx, dy);
    const light = (dx + dy) * gain / (metres + slope * gain);
    const distance = Math.abs(heights[i] - step * Math.round(heights[i] / step));
    const contour = zoom < 10 || slope < 0.2 ? 0 : Math.max(0, 1 - distance / (slope * 0.95));
    const shade = 70 * light - 58 * contour;
    pixels[i * 4] = 201 + shade;
    pixels[i * 4 + 1] = 216 + shade;
    pixels[i * 4 + 2] = 198 + shade;
    pixels[i * 4 + 3] = heights[i] <= 0 && slope < 0.01 ? 0 : 255;
  }
}

// MapLibre aborts requests on a pan. Only fetch the visible tiles, and let
// the browser cache the height PNGs across visits.
maplibregl.addProtocol('relief', async ({ url }, { signal }) => {
  const tile = url.slice('relief://'.length);
  const [zoom, , row] = tile.replace('.png', '').split('/').map(Number);
  const response = await fetch(TERRAIN + tile, { signal });
  if (!response.ok) throw new Error('Terrain unavailable');
  const bitmap = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' });
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const image = ctx.getImageData(0, 0, SIZE, SIZE);
  draw(image.data, zoom, row);
  ctx.putImageData(image, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
  if (!blob) throw new Error('Could not draw terrain');
  return { data: await blob.arrayBuffer() };
});

export default maplibregl;
