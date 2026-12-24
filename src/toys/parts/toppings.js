import * as T from '../../lib/three.js';
import { planes, star } from '../../shapes/geometry.js';

// a small flat five-point star, for sequins inside the clear jellies
let STARG = null;
const starGeo = () => {
  if (STARG) return STARG;
  const sh = new T.Shape();
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2,
      r = k % 2 ? 0.42 : 1;
    sh[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new T.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false });
  g.translate(0, 0, -0.125);
  g.rotateX(Math.PI / 2);
  return (STARG = g);
};
// merge a few simple shapes into one geometry, for toppings made of parts
const mergeG = (list) => {
  const P = [],
    Nn = [];
  for (const g of list) {
    const n = g.index ? g.toNonIndexed() : g;
    P.push(...n.attributes.position.array);
    Nn.push(...n.attributes.normal.array);
  }
  const r = new T.BufferGeometry();
  r.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  r.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3));
  return r;
};
// evenly spread points on the top face, away from the edges, for toppings
function topSpots(sq, n, ex, ez) {
  const ids = [];
  for (let i = 0; i < sq.N; i++) {
    const y = sq.rn[i * 3 + 1],
      x = sq.rest[i * 3],
      z = sq.rest[i * 3 + 2];
    if (y > 0.85 && Math.abs(x) < ex && Math.abs(z) < ez) ids.push(i);
  }
  const out = [];
  let best = ids[0],
    bd = 1e9;
  for (const i of ids) {
    const d = sq.rest[i * 3] ** 2 + sq.rest[i * 3 + 2] ** 2;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  const dist = ids.map(() => 1e9);
  let cur = best;
  for (let k = 0; k < n; k++) {
    out.push(cur);
    let far = 0,
      fd = -1;
    ids.forEach((i, q) => {
      const d = (sq.rest[i * 3] - sq.rest[cur * 3]) ** 2 + (sq.rest[i * 3 + 2] - sq.rest[cur * 3 + 2]) ** 2;
      if (d < dist[q]) dist[q] = d;
      if (dist[q] > fd) {
        fd = dist[q];
        far = i;
      }
    });
    cur = far;
  }
  return out;
}
const topBlock = () =>
  star(
    planes(
      [
        [1, 0, 0, 0.8],
        [-1, 0, 0, 0.8],
        [0, 1, 0, 0.38],
        [0, -1, 0, 0.38],
        [0, 0, 1, 0.55],
        [0, 0, -1, 0.55],
      ],
      10,
    ),
  );
const butterColor = (p, n) => (n.y > 0.5 ? '#fde89c' : '#f8d676');
export { butterColor, mergeG, starGeo, topBlock, topSpots };
