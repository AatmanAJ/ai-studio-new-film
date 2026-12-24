/** Finds what a ray meets among the city's triangles, through a tree of boxes around them. */

/** Triangles that a box may hold before it is split. */
const LEAF = 4;
const BINS = 12;
/** Boxes flatter than this are treated as this thick, so that a ray along a wall still meets it. */
const THIN = 1e-6;

export class RayTree {
  /** Corner a and the edges to b and c for each triangle, in tree order. */
  readonly #shapes: Float64Array;
  /** The number each triangle had in the model. */
  readonly #original: Int32Array;
  /** Six bounds for each box. */
  readonly #bounds: Float32Array;
  /** For a leaf the first triangle, for a fork its second child (the first one follows the fork itself). */
  readonly #link: Int32Array;
  /** Triangles in a leaf, 0 for a fork. */
  readonly #count: Uint16Array;
  readonly #axis: Uint8Array;
  readonly #stack = new Int32Array(96);

  /** Where the last ray that met something met it: how far along, on which triangle, and where on that. */
  distance = 0;
  triangle = -1;
  u = 0;
  v = 0;

  constructor(corners: readonly number[]) {
    const total = corners.length / 9;
    const low = new Float32Array(total * 3);
    const high = new Float32Array(total * 3);
    const middle = new Float32Array(total * 3);
    for (let t = 0; t < total; t++) {
      for (let k = 0; k < 3; k++) {
        const [a, b, c] = [corners[t * 9 + k], corners[t * 9 + 3 + k], corners[t * 9 + 6 + k]];
        low[t * 3 + k] = Math.min(a, b, c) - THIN;
        high[t * 3 + k] = Math.max(a, b, c) + THIN;
        middle[t * 3 + k] = (a + b + c) / 3;
      }
    }
    const order = Int32Array.from({ length: total }, (_, i) => i);
    this.#bounds = new Float32Array(total * 12);
    this.#link = new Int32Array(total * 2);
    this.#count = new Uint16Array(total * 2);
    this.#axis = new Uint8Array(total * 2);
    let nodes = 0;

    const build = (first: number, last: number): number => {
      const node = nodes++;
      const box = boundsOf(order, first, last, low, high);
      this.#bounds.set(box, node * 6);
      const split = last - first > LEAF ? cheapestSplit(order, first, last, low, high, middle) : undefined;
      if (!split) {
        this.#link[node] = first;
        this.#count[node] = last - first;
        return node;
      }
      this.#axis[node] = split.axis;
      build(first, split.at);
      this.#link[node] = build(split.at, last);
      return node;
    };
    build(0, total);

    this.#original = order;
    this.#shapes = new Float64Array(total * 9);
    order.forEach((t, i) => {
      for (let k = 0; k < 3; k++) {
        const a = corners[t * 9 + k];
        this.#shapes[i * 9 + k] = a;
        this.#shapes[i * 9 + 3 + k] = corners[t * 9 + 3 + k] - a;
        this.#shapes[i * 9 + 6 + k] = corners[t * 9 + 6 + k] - a;
      }
    });
  }

  /**
   * Follows a ray for at most `reach`. With `any` it stops at the first triangle it finds, which is enough to know that
   * something is in the way.
   */
  hit(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, reach: number, any: boolean): boolean {
    const bounds = this.#bounds;
    const shapes = this.#shapes;
    const stack = this.#stack;
    const ix = 1 / (dx || 1e-12);
    const iy = 1 / (dy || 1e-12);
    const iz = 1 / (dz || 1e-12);
    let nearest = reach;
    let found = -1;
    let depth = 0;
    let node = 0;
    for (;;) {
      const b = node * 6;
      const x0 = (bounds[b] - ox) * ix;
      const x1 = (bounds[b + 3] - ox) * ix;
      const y0 = (bounds[b + 1] - oy) * iy;
      const y1 = (bounds[b + 4] - oy) * iy;
      const z0 = (bounds[b + 2] - oz) * iz;
      const z1 = (bounds[b + 5] - oz) * iz;
      const enter = Math.max(x0 < x1 ? x0 : x1, y0 < y1 ? y0 : y1, z0 < z1 ? z0 : z1);
      const leave = Math.min(x0 < x1 ? x1 : x0, y0 < y1 ? y1 : y0, z0 < z1 ? z1 : z0);
      if (enter <= leave && leave >= 0 && enter < nearest) {
        const count = this.#count[node];
        if (count === 0) {
          const axis = this.#axis[node];
          const back = axis === 0 ? dx < 0 : axis === 1 ? dy < 0 : dz < 0;
          stack[depth++] = back ? node + 1 : this.#link[node];
          node = back ? this.#link[node] : node + 1;
          continue;
        }
        for (let t = this.#link[node], end = t + count; t < end; t++) {
          const s = t * 9;
          const e1x = shapes[s + 3];
          const e1y = shapes[s + 4];
          const e1z = shapes[s + 5];
          const e2x = shapes[s + 6];
          const e2y = shapes[s + 7];
          const e2z = shapes[s + 8];
          const px = dy * e2z - dz * e2y;
          const py = dz * e2x - dx * e2z;
          const pz = dx * e2y - dy * e2x;
          const det = e1x * px + e1y * py + e1z * pz;
          if (det > -1e-12 && det < 1e-12) continue;
          const inverse = 1 / det;
          const tx = ox - shapes[s];
          const ty = oy - shapes[s + 1];
          const tz = oz - shapes[s + 2];
          const u = (tx * px + ty * py + tz * pz) * inverse;
          if (u < 0 || u > 1) continue;
          const qx = ty * e1z - tz * e1y;
          const qy = tz * e1x - tx * e1z;
          const qz = tx * e1y - ty * e1x;
          const v = (dx * qx + dy * qy + dz * qz) * inverse;
          if (v < 0 || u + v > 1) continue;
          const distance = (e2x * qx + e2y * qy + e2z * qz) * inverse;
          if (distance <= 0 || distance >= nearest) continue;
          if (any) return true;
          nearest = distance;
          found = t;
          this.u = u;
          this.v = v;
        }
      }
      if (depth === 0) break;
      node = stack[--depth];
    }
    if (found < 0) return false;
    this.distance = nearest;
    this.triangle = this.#original[found];
    return true;
  }
}

function boundsOf(order: Int32Array, first: number, last: number, low: Float32Array, high: Float32Array): number[] {
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = first; i < last; i++) {
    for (let k = 0; k < 3; k++) {
      box[k] = Math.min(box[k], low[order[i] * 3 + k]);
      box[k + 3] = Math.max(box[k + 3], high[order[i] * 3 + k]);
    }
  }
  return box;
}

const area = (box: readonly number[]): number => {
  const [x, y, z] = [box[3] - box[0], box[4] - box[1], box[5] - box[2]];
  return x * y + y * z + z * x;
};

/** Sorts a run of triangles into two halves where the boxes around them are smallest (surface area heuristic). */
function cheapestSplit(
  order: Int32Array, first: number, last: number, low: Float32Array, high: Float32Array, middle: Float32Array,
): { axis: number; at: number } | undefined {
  let best = { cost: Infinity, axis: 0, from: 0, width: 0, bin: 0 };
  for (let axis = 0; axis < 3; axis++) {
    let [from, to] = [Infinity, -Infinity];
    for (let i = first; i < last; i++) {
      const m = middle[order[i] * 3 + axis];
      from = Math.min(from, m);
      to = Math.max(to, m);
    }
    const width = (to - from) / BINS;
    if (!(width > 1e-9)) continue;
    const bins = Array.from({ length: BINS }, () => ({ box: boundsOf(order, 0, 0, low, high), count: 0 }));
    for (let i = first; i < last; i++) {
      const t = order[i];
      const bin = bins[Math.min(BINS - 1, Math.floor((middle[t * 3 + axis] - from) / width))];
      bin.count++;
      for (let k = 0; k < 3; k++) {
        bin.box[k] = Math.min(bin.box[k], low[t * 3 + k]);
        bin.box[k + 3] = Math.max(bin.box[k + 3], high[t * 3 + k]);
      }
    }
    for (let bin = 1; bin < BINS; bin++) {
      const [left, right] = [union(bins.slice(0, bin)), union(bins.slice(bin))];
      if (left.count === 0 || right.count === 0) continue;
      const cost = area(left.box) * left.count + area(right.box) * right.count;
      if (cost < best.cost) best = { cost, axis, from, width, bin };
    }
  }
  if (best.cost === Infinity) return undefined;
  let at = first;
  for (let i = first; i < last; i++) {
    const t = order[i];
    if (Math.min(BINS - 1, Math.floor((middle[t * 3 + best.axis] - best.from) / best.width)) >= best.bin) continue;
    order[i] = order[at];
    order[at++] = t;
  }
  return { axis: best.axis, at };
}

function union(parts: ReadonlyArray<{ box: readonly number[]; count: number }>): { box: number[]; count: number } {
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  let count = 0;
  for (const part of parts) {
    count += part.count;
    for (let k = 0; k < 3; k++) {
      box[k] = Math.min(box[k], part.box[k]);
      box[k + 3] = Math.max(box[k + 3], part.box[k + 3]);
    }
  }
  return { box, count };
}
