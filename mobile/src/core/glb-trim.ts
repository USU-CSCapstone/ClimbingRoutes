// Cleaning a wall model: finding the loose pieces of a photogrammetry mesh,
// deciding which triangles a clean-up removes, and writing the GLB again
// without them. The moderator's viewer and the save step both use this file,
// so what is saved is exactly what the screen showed.
//
// The GLB is rewritten by hand rather than with a 3D library's exporter,
// because an exporter would compress the textures a second time. Here every
// image is copied byte for byte.
import type { Vec3 } from './models';

/** One drawable part of a mesh: a glTF primitive, or a three.js geometry. */
export interface MeshPart {
  /** x, y, z of each vertex, in the mesh's own coordinates. */
  positions: Float32Array;
  /** Three vertex numbers per triangle. */
  index: ArrayLike<number>;
}

export interface Pieces {
  /** For each part, the piece each vertex belongs to, or -1 if no triangle uses it. */
  vertexPiece: Int32Array[];
  /** Triangles in each piece, biggest piece first. Piece 0 is the wall itself. */
  triangles: number[];
  /** One vertex position of each piece, which names the piece outside this run. */
  seeds: Vec3[];
  /** The piece with a vertex at exactly this position, or -1. */
  pieceAt(position: Vec3): number;
}

/**
 * A slice of space between two parallel planes, in the mesh's own coordinates.
 * A point is inside when `min <= normal · point <= max`. Three of them make
 * the crop box.
 */
export interface Slab {
  normal: Vec3;
  min: number;
  max: number;
}

/** What a clean-up removes, as plain data. */
export interface CleanUpEdit {
  /** One vertex position from each piece to remove. */
  seeds: Vec3[];
  /** The crop box. Empty when cropping is off. */
  slabs: Slab[];
}

/** Vertex flag: the vertex belongs to a piece marked for removal. */
export const IN_MARKED_PIECE = 1;
/** Vertex flag: the vertex is outside the crop box. */
export const OUTSIDE_CROP = 2;

/**
 * Splits a mesh into its connected pieces. Vertices are joined by position,
 * not by vertex number: RealityScan gives a point on a texture seam one vertex
 * per side, and splits a big wall over several parts, so joining by number
 * would call every texture island its own piece.
 */
export function findPieces(parts: MeshPart[]): Pieces {
  const offsets: number[] = [];
  let total = 0;
  for (const part of parts) {
    offsets.push(total);
    total += part.positions.length / 3;
  }

  // A hash table from position to the first vertex seen there.
  let size = 1024;
  while (size < total * 2) size *= 2;
  const table = new Int32Array(size).fill(-1);
  const mask = size - 1;
  const partOf = (vertex: number) => {
    let p = parts.length - 1;
    while (offsets[p] > vertex) p--;
    return p;
  };
  // The hash reads each float's bits. Zero is hashed as one value, since 0 and -0 are the same place.
  const scratch = new Float32Array(3);
  const scratchBits = new Uint32Array(scratch.buffer);
  const hash = (x: number, y: number, z: number) => {
    scratch[0] = x === 0 ? 0 : x;
    scratch[1] = y === 0 ? 0 : y;
    scratch[2] = z === 0 ? 0 : z;
    let h = Math.imul(scratchBits[0], 0x9e3779b1);
    h = Math.imul(h ^ (h >>> 15) ^ scratchBits[1], 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13) ^ scratchBits[2], 0xc2b2ae35);
    return (h ^ (h >>> 16)) & mask;
  };
  /** The first vertex at a position, or -1. With `add`, a new position is stored as that vertex. */
  const firstAt = (x: number, y: number, z: number, add: number) => {
    for (let slot = hash(x, y, z); ; slot = (slot + 1) & mask) {
      const found = table[slot];
      if (found < 0) {
        if (add >= 0) table[slot] = add;
        return add;
      }
      const p = partOf(found);
      const at = (found - offsets[p]) * 3;
      const positions = parts[p].positions;
      if (positions[at] === x && positions[at + 1] === y && positions[at + 2] === z) return found;
    }
  };

  // Union-find over vertices. Vertices at one position start in the same set.
  const parent = new Int32Array(total);
  parts.forEach((part, p) => {
    const { positions } = part;
    for (let v = 0, n = positions.length / 3; v < n; v++) {
      parent[offsets[p] + v] = firstAt(positions[3 * v], positions[3 * v + 1], positions[3 * v + 2], offsets[p] + v);
    }
  });
  const find = (v: number) => {
    while (parent[v] !== v) {
      parent[v] = parent[parent[v]];
      v = parent[v];
    }
    return v;
  };
  parts.forEach((part, p) => {
    const { index } = part;
    for (let i = 0; i + 2 < index.length; i += 3) {
      const a = find(offsets[p] + index[i]);
      const b = find(offsets[p] + index[i + 1]);
      if (a !== b) parent[b] = a;
      const c = find(offsets[p] + index[i + 2]);
      if (c !== a) parent[c] = a;
    }
  });

  // Count each set's triangles, then number the sets biggest first.
  const counts = new Int32Array(total);
  parts.forEach((part, p) => {
    const { index } = part;
    for (let i = 0; i + 2 < index.length; i += 3) counts[find(offsets[p] + index[i])]++;
  });
  const roots: number[] = [];
  for (let v = 0; v < total; v++) if (counts[v] > 0) roots.push(v);
  roots.sort((a, b) => counts[b] - counts[a] || a - b);
  const pieceOfRoot = new Int32Array(total).fill(-1);
  roots.forEach((root, piece) => (pieceOfRoot[root] = piece));

  const vertexPiece = parts.map((part, p) => {
    const n = part.positions.length / 3;
    const out = new Int32Array(n);
    for (let v = 0; v < n; v++) out[v] = pieceOfRoot[find(offsets[p] + v)];
    return out;
  });
  const positionOf = (vertex: number): Vec3 => {
    const p = partOf(vertex);
    const at = (vertex - offsets[p]) * 3;
    const positions = parts[p].positions;
    return [positions[at], positions[at + 1], positions[at + 2]];
  };
  return {
    vertexPiece,
    triangles: roots.map((root) => counts[root]),
    seeds: roots.map(positionOf),
    pieceAt([x, y, z]) {
      const vertex = firstAt(x, y, z, -1);
      return vertex < 0 ? -1 : pieceOfRoot[find(vertex)];
    },
  };
}

/**
 * Flags each vertex of a part: IN_MARKED_PIECE, OUTSIDE_CROP, both or neither.
 * `marked` says, per piece, whether it is to be removed.
 */
export function flagVertices(part: MeshPart, vertexPiece: Int32Array, marked: ArrayLike<boolean | number>, slabs: Slab[]): Uint8Array {
  const { positions } = part;
  const n = positions.length / 3;
  const flags = new Uint8Array(n);
  for (let v = 0; v < n; v++) {
    const piece = vertexPiece[v];
    if (piece >= 0 && marked[piece]) flags[v] = IN_MARKED_PIECE;
  }
  for (const { normal, min, max } of slabs) {
    for (let v = 0; v < n; v++) {
      const d = normal[0] * positions[3 * v] + normal[1] * positions[3 * v + 1] + normal[2] * positions[3 * v + 2];
      if (d < min || d > max) flags[v] |= OUTSIDE_CROP;
    }
  }
  return flags;
}

/**
 * Whether a triangle goes, from its three vertices' flags: it is in a marked
 * piece, or at least two of its corners are outside the crop box. Triangles
 * are removed whole, never cut, so no vertex moves and route lines stay valid.
 */
export function triangleRemoved(a: number, b: number, c: number): boolean {
  if (a & IN_MARKED_PIECE) return true;
  return (a >> 1) + (b >> 1) + (c >> 1) >= 2;
}

/** How many of a part's triangles go. */
export function countRemoved(index: ArrayLike<number>, flags: Uint8Array): number {
  let removed = 0;
  for (let i = 0; i + 2 < index.length; i += 3) {
    if (triangleRemoved(flags[index[i]], flags[index[i + 1]], flags[index[i + 2]])) removed++;
  }
  return removed;
}

export interface TrimResult {
  /** The new GLB file. */
  file: Uint8Array;
  /** Triangles in the file before and after. */
  before: number;
  triangles: number;
}

const GLB_MAGIC = 0x46546c67;
const CHUNK_JSON = 0x4e4f534a;
const CHUNK_BIN = 0x004e4942;
const FLOAT = 5126;
const INDEX_TYPES: Record<number, { bytes: number; read: 'getUint8' | 'getUint16' | 'getUint32'; write: 'setUint8' | 'setUint16' | 'setUint32' }> = {
  5121: { bytes: 1, read: 'getUint8', write: 'setUint8' },
  5123: { bytes: 2, read: 'getUint16', write: 'setUint16' },
  5125: { bytes: 4, read: 'getUint32', write: 'setUint32' },
};
const COMPONENT_BYTES: Record<number, number> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const TYPE_COUNT: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };

// Only the parts of glTF this file reads. Everything else in the JSON is kept as it is.
interface GltfAccessor {
  bufferView?: number;
  byteOffset?: number;
  componentType: number;
  type: string;
  count: number;
  min?: number[];
  max?: number[];
  sparse?: unknown;
}
interface GltfBufferView {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
  byteStride?: number;
  target?: number;
}
interface GltfPrimitive {
  attributes: Record<string, number>;
  indices?: number;
  mode?: number;
  targets?: unknown;
  extensions?: unknown;
}
interface Gltf {
  accessors?: GltfAccessor[];
  bufferViews?: GltfBufferView[];
  buffers?: { byteLength: number; uri?: string }[];
  meshes?: { primitives: GltfPrimitive[] }[];
  nodes?: { mesh?: number }[];
  images?: { bufferView?: number; uri?: string }[];
  animations?: unknown;
  skins?: unknown;
  extensionsRequired?: string[];
}

/** The same message for every file this can't safely rewrite. */
function unsupported(why: string): Error {
  return new Error(`This model can't be cleaned up here: ${why}.`);
}

/**
 * Writes a GLB again without the triangles a clean-up removes, and without the
 * vertices only they used. Kept vertices keep their exact positions and
 * texture coordinates, and every image keeps its exact bytes. Throws for a
 * file that isn't a plain RealityScan export, rather than guess.
 */
export function trimGlb(file: Uint8Array, edit: CleanUpEdit): TrimResult {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (file.byteLength < 20 || view.getUint32(0, true) !== GLB_MAGIC) throw new Error("The file isn't a GLB model.");
  if (view.getUint32(4, true) !== 2 || view.getUint32(8, true) !== file.byteLength) {
    throw new Error("The model file is cut off or isn't glTF 2.");
  }
  const jsonLength = view.getUint32(12, true);
  if (view.getUint32(16, true) !== CHUNK_JSON) throw new Error("The model file doesn't start with its description.");
  const json = JSON.parse(new TextDecoder().decode(file.subarray(20, 20 + jsonLength))) as Gltf;
  const binHeader = 20 + jsonLength;
  if (binHeader + 8 > file.byteLength || view.getUint32(binHeader + 4, true) !== CHUNK_BIN) {
    throw unsupported('its data is not inside the file');
  }
  const bin = file.subarray(binHeader + 8, binHeader + 8 + view.getUint32(binHeader, true));

  const accessors = json.accessors ?? [];
  const bufferViews = json.bufferViews ?? [];
  if (json.animations || json.skins) throw unsupported('it has animations or skins');
  if (json.extensionsRequired?.length) throw unsupported(`it needs ${json.extensionsRequired.join(', ')}`);
  if (json.buffers?.length !== 1 || json.buffers[0].uri !== undefined) throw unsupported('its data is not in one embedded buffer');
  if (json.meshes?.length !== 1) throw unsupported('it has more than one mesh');
  if ((json.nodes ?? []).filter((n) => n.mesh !== undefined).length !== 1) throw unsupported('its mesh is placed more than once');
  if ((json.images ?? []).some((image) => image.bufferView === undefined)) throw unsupported('its textures are not inside the file');
  const primitives = json.meshes[0].primitives;

  // Each piece of geometry data must belong to one primitive only, so rewriting one can't break another.
  const accessorUses = new Map<number, number>();
  const viewUses = new Map<number, number>();
  for (const primitive of primitives) {
    if ((primitive.mode ?? 4) !== 4) throw unsupported('it is not made of plain triangles');
    if (primitive.indices === undefined) throw unsupported('its triangles have no index');
    if (primitive.targets || primitive.extensions) throw unsupported('it has morph targets or compressed geometry');
    if (primitive.attributes.POSITION === undefined) throw unsupported('a part has no positions');
    for (const a of [...Object.values(primitive.attributes), primitive.indices]) {
      accessorUses.set(a, (accessorUses.get(a) ?? 0) + 1);
    }
  }
  for (const [a, uses] of accessorUses) {
    const accessor = accessors[a];
    if (!accessor || accessor.bufferView === undefined || accessor.sparse) throw unsupported('it has sparse or missing data');
    if (uses > 1) throw unsupported('two parts share the same data');
    viewUses.set(accessor.bufferView, (viewUses.get(accessor.bufferView) ?? 0) + 1);
  }
  for (const uses of viewUses.values()) if (uses > 1) throw unsupported('its data is interleaved');

  /** An accessor's elements, packed tightly in a copy, so a stride or an odd offset doesn't matter. */
  function read(a: number): { bytes: Uint8Array; elementBytes: number } {
    const accessor = accessors[a];
    const bufferView = bufferViews[accessor.bufferView!];
    const elementBytes = COMPONENT_BYTES[accessor.componentType] * TYPE_COUNT[accessor.type];
    if (!elementBytes) throw unsupported('it has data of an unknown type');
    const stride = bufferView.byteStride || elementBytes;
    const start = (bufferView.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    if (start + stride * (accessor.count - 1) + elementBytes > bin.byteLength) throw new Error('The model file is cut off.');
    const bytes = new Uint8Array(accessor.count * elementBytes);
    if (stride === elementBytes) bytes.set(bin.subarray(start, start + bytes.byteLength));
    else for (let i = 0; i < accessor.count; i++) bytes.set(bin.subarray(start + i * stride, start + i * stride + elementBytes), i * elementBytes);
    return { bytes, elementBytes };
  }

  const parts = primitives.map((primitive): MeshPart => {
    const position = accessors[primitive.attributes.POSITION];
    if (position.componentType !== FLOAT || position.type !== 'VEC3') throw unsupported('its positions are not plain floats');
    const indexAccessor = accessors[primitive.indices!];
    const type = INDEX_TYPES[indexAccessor.componentType];
    if (!type || indexAccessor.type !== 'SCALAR') throw unsupported('its triangle index has an unknown type');
    const raw = read(primitive.indices!).bytes;
    const rawView = new DataView(raw.buffer);
    const index = new Uint32Array(indexAccessor.count);
    for (let i = 0; i < index.length; i++) index[i] = rawView[type.read](i * type.bytes, true);
    return { positions: new Float32Array(read(primitive.attributes.POSITION).bytes.buffer), index };
  });

  const pieces = findPieces(parts);
  const marked = new Uint8Array(pieces.triangles.length);
  for (const seed of edit.seeds) {
    const piece = pieces.pieceAt(seed);
    if (piece < 0) throw new Error("A marked piece wasn't found in the model file. Nothing was saved.");
    marked[piece] = 1;
  }

  // The new binary chunk: trimmed geometry first, then every image as it was.
  const chunks: Uint8Array[] = [];
  const newViews: GltfBufferView[] = [];
  const newAccessors: GltfAccessor[] = [];
  let length = 0;
  function addView(bytes: Uint8Array, target?: number): number {
    const pad = (4 - (length % 4)) % 4;
    if (pad) chunks.push(new Uint8Array(pad));
    length += pad;
    const bufferView: GltfBufferView = { buffer: 0, byteOffset: length, byteLength: bytes.byteLength };
    if (target !== undefined) bufferView.target = target;
    newViews.push(bufferView);
    chunks.push(bytes);
    length += bytes.byteLength;
    return newViews.length - 1;
  }
  function addAccessor(old: number, bytes: Uint8Array, count: number): GltfAccessor {
    const { byteOffset: _, ...rest } = accessors[old];
    const accessor = { ...rest, bufferView: addView(bytes, bufferViews[accessors[old].bufferView!].target), count };
    newAccessors.push(accessor);
    return accessor;
  }

  let before = 0;
  let triangles = 0;
  const keptPrimitives: GltfPrimitive[] = [];
  primitives.forEach((primitive, p) => {
    const part = parts[p];
    const index = part.index as Uint32Array;
    const flags = flagVertices(part, pieces.vertexPiece[p], marked, edit.slabs);
    before += index.length / 3;

    // New numbers for the vertices the kept triangles use, in their old order.
    const vertexCount = part.positions.length / 3;
    const remap = new Int32Array(vertexCount).fill(-1);
    let keptIndices = 0;
    for (let i = 0; i + 2 < index.length; i += 3) {
      if (triangleRemoved(flags[index[i]], flags[index[i + 1]], flags[index[i + 2]])) continue;
      remap[index[i]] = remap[index[i + 1]] = remap[index[i + 2]] = 0;
      keptIndices += 3;
    }
    // A part with nothing left is dropped: glTF doesn't allow empty data.
    if (!keptIndices) return;
    let keptVertices = 0;
    for (let v = 0; v < vertexCount; v++) if (remap[v] === 0) remap[v] = keptVertices++;

    const attributes: Record<string, number> = {};
    for (const [name, a] of Object.entries(primitive.attributes)) {
      const { bytes, elementBytes } = read(a);
      const out = new Uint8Array(keptVertices * elementBytes);
      for (let v = 0; v < vertexCount; v++) {
        if (remap[v] >= 0) out.set(bytes.subarray(v * elementBytes, (v + 1) * elementBytes), remap[v] * elementBytes);
      }
      const accessor = addAccessor(a, out, keptVertices);
      if (name === 'POSITION') {
        // glTF needs the bounds of the positions, and they shrink with the mesh.
        const kept = new Float32Array(out.buffer);
        const min = [Infinity, Infinity, Infinity];
        const max = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < kept.length; i++) {
          if (kept[i] < min[i % 3]) min[i % 3] = kept[i];
          if (kept[i] > max[i % 3]) max[i % 3] = kept[i];
        }
        accessor.min = min;
        accessor.max = max;
      } else {
        delete accessor.min;
        delete accessor.max;
      }
      attributes[name] = newAccessors.length - 1;
    }

    const type = INDEX_TYPES[accessors[primitive.indices!].componentType];
    const out = new Uint8Array(keptIndices * type.bytes);
    const outView = new DataView(out.buffer);
    let at = 0;
    for (let i = 0; i + 2 < index.length; i += 3) {
      if (triangleRemoved(flags[index[i]], flags[index[i + 1]], flags[index[i + 2]])) continue;
      for (let k = 0; k < 3; k++, at++) outView[type.write](at * type.bytes, remap[index[i + k]], true);
    }
    const indexAccessor = addAccessor(primitive.indices!, out, keptIndices);
    delete indexAccessor.min;
    delete indexAccessor.max;
    keptPrimitives.push({ ...primitive, attributes, indices: newAccessors.length - 1 });
    triangles += keptIndices / 3;
  });
  if (!triangles) throw new Error('That would remove the whole model. Nothing was saved.');

  const images = (json.images ?? []).map((image) => {
    const old = bufferViews[image.bufferView!];
    const start = old.byteOffset ?? 0;
    return { ...image, bufferView: addView(bin.subarray(start, start + old.byteLength)) };
  });
  const tail = (4 - (length % 4)) % 4;
  if (tail) chunks.push(new Uint8Array(tail));
  length += tail;

  const out: Gltf = {
    ...json,
    accessors: newAccessors,
    bufferViews: newViews,
    buffers: [{ byteLength: length }],
    meshes: [{ ...json.meshes[0], primitives: keptPrimitives }],
  };
  if (json.images) out.images = images;

  const jsonBytes = new TextEncoder().encode(JSON.stringify(out));
  const jsonPadded = jsonBytes.byteLength + ((4 - (jsonBytes.byteLength % 4)) % 4);
  const result = new Uint8Array(12 + 8 + jsonPadded + 8 + length);
  const resultView = new DataView(result.buffer);
  resultView.setUint32(0, GLB_MAGIC, true);
  resultView.setUint32(4, 2, true);
  resultView.setUint32(8, result.byteLength, true);
  resultView.setUint32(12, jsonPadded, true);
  resultView.setUint32(16, CHUNK_JSON, true);
  // The description is padded with spaces, the data with zeros, as the format asks.
  result.fill(0x20, 20, 20 + jsonPadded);
  result.set(jsonBytes, 20);
  resultView.setUint32(20 + jsonPadded, length, true);
  resultView.setUint32(24 + jsonPadded, CHUNK_BIN, true);
  let offset = 28 + jsonPadded;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { file: result, before, triangles };
}
