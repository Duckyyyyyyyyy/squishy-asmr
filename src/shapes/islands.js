// A broken sheet can be in several bits that do not touch: the cracks run right through the toy, so one piece may hold
// a scrap of the front and a scrap of the back. Off the toy, each bit has to fall by itself.
import * as T from '../lib/three.js';

const FEW = 6; // corners: anything smaller is dust

/** @param {T.BufferGeometry} g loose triangles, three corners each @returns {{ g: T.BufferGeometry, at: T.Vector3 }[] | null} */
export function islands(g) {
  const p = g.attributes.position.array;
  const n = p.length / 3;
  const home = Int32Array.from({ length: n }, (_, i) => i);
  const root = (i) => {
    while (home[i] !== i) i = home[i] = home[home[i]];
    return i;
  };
  const seen = new Map();
  for (let i = 0; i < n; i++) {
    const k =
      ((Math.round(p[i * 3] * 2e3) + 8192) * 16384 + Math.round(p[i * 3 + 1] * 2e3) + 8192) * 16384 +
      Math.round(p[i * 3 + 2] * 2e3) +
      8192;
    const j = seen.get(k);
    if (j === undefined) seen.set(k, i);
    else home[root(i)] = root(j);
    if (i % 3) home[root(i)] = root(i - 1);
  }
  const bits = new Map();
  for (let t = 0; t < n; t += 3) {
    const r = root(t);
    if (!bits.has(r)) bits.set(r, []);
    bits.get(r).push(t, t + 1, t + 2);
  }
  // the top and the underside of a thin sheet hang together only through its broken sides; without those, by place
  if (bits.size < 2) return null;
  const boxes = [...bits.values()].map((list) => {
    const b = new T.Box3();
    const v = new T.Vector3();
    for (const i of list) b.expandByPoint(v.fromArray(p, i * 3));
    return { list, b: b.expandByScalar(0.02) };
  });
  boxes.sort((a, b) => b.list.length - a.list.length);
  const groups = [];
  for (const x of boxes) {
    const near = groups.find((y) => y.b.intersectsBox(x.b));
    if (near) {
      near.list = near.list.concat(x.list);
      near.b.union(x.b);
    } else groups.push(x);
  }
  if (groups.length < 2) return null;
  return groups
    .filter((x) => x.list.length > FEW)
    .map(({ list }) => {
      const out = new T.BufferGeometry();
      for (const [name, a] of Object.entries(g.attributes)) {
        const s = a.itemSize;
        const to = new Float32Array(list.length * s);
        list.forEach((i, k) => {
          for (let c = 0; c < s; c++) to[k * s + c] = a.array[i * s + c];
        });
        out.setAttribute(name, new T.BufferAttribute(to, s));
      }
      out.computeBoundingBox();
      const at = out.boundingBox.getCenter(new T.Vector3());
      out.translate(-at.x, -at.y, -at.z);
      return { g: out, at };
    });
}
