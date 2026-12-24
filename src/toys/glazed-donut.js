import * as T from '../lib/three.js';
import { deco } from '../render/deco.js';
import { merge } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Glazed donut',
  cat: 'Food',
  sq: '#ffc2d6',
  sw: ['#f78fb8', '#e2ac6c'],
  yaw: 0,
  pitch: 0.55,
  note: 'A mochi donut with a glossy glaze. Airy puffs, and a sticky click when you let go.',
  k: 13,
  c: 20,
  depth: 0.32,
  rough: 0.45,
  cc: 0.35,
  pop: 1.2,
  infl: 0.6,
  snd: 'donut',
  shape: () => {
    const g = new T.TorusGeometry(0.62, 0.33, 48, 96);
    g.rotateX(Math.PI / 2);
    g.scale(1, 0.82, 1);
    return merge(g);
  },
  color: (p) => {
    const a = Math.atan2(p.z, p.x);
    if (p.y > 0.03 + 0.05 * Math.sin(a * 7) + 0.02 * Math.sin(a * 13)) return '#f78fb8';
    return Math.abs(p.y) < 0.07 && Math.hypot(p.x, p.z) > 0.8 ? '#f2cb95' : '#e2ac6c';
  },
  decor: (sq) => {
    const geo = new T.CylinderGeometry(0.017, 0.017, 0.09, 6);
    geo.rotateZ(Math.PI / 2);
    const cols = ['#ffffff', '#7cc7ff', '#ffd34d', '#8fe39a', '#c49bff'];
    const r = sq.rest,
      cand = [];
    for (let i = 0; i < sq.N; i++) if (r[i * 3 + 1] > 0.17) cand.push(i);
    for (let k = 0; k < 42; k++)
      deco(sq, geo, cols[k % 5], null, {
        vi: cand[Math.floor(Math.random() * cand.length)],
        orient: true,
        off: 0.006,
        spin: Math.random() * 6.3,
        r: 0.4,
      });
  },
};
