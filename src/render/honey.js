// Honey squeezed out of a comb: a bead swells where you press, hangs on a thread, drops slowly and spreads into a pool.
import * as T from '../lib/three.js';
import { C, rnd } from '../lib/util.js';
import { giveStudioLight, scene } from './scene.js';

const MOST = 26;
const FLOOR = -0.855;
const GROW = 0.45; // seconds a bead takes to fill
const stuff = new T.MeshPhysicalMaterial({
  color: C('#f59206'),
  emissive: C('#d06a00'),
  emissiveIntensity: 0.25,
  envMapIntensity: 0.4,
  roughness: 0.08,
  clearcoat: 1,
  clearcoatRoughness: 0.05,
  transparent: true,
  opacity: 0.93,
});
const make = (g) => {
  const m = new T.InstancedMesh(g, stuff, MOST);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.frustumCulled = false;
  m.visible = false;
  scene.add(m);
  return m;
};
const beads = make(new T.SphereGeometry(1, 18, 14));
const threads = make(new T.CylinderGeometry(0.75, 1, 1, 8, 1, true).translate(0, -0.5, 0));
const from = new T.Vector3();
const box = new T.Object3D();
/** @type {any[]} */
let drops = [];

export const clearHoney = () => {
  drops = [];
  beads.visible = threads.visible = false;
};

/** @param {any} sq @param {any[]} presses @param {number} dt */
export function oozeHoney(sq, presses, dt) {
  for (const p of presses) {
    if (p.mode === 'stretch' || !(p.depth > 0.02)) continue;
    const pushing = Math.max(0, (p.depth - (p.oozed ?? 0)) / dt);
    p.oozed = p.depth;
    p.honey = (p.honey ?? 1) + dt * (1.1 + 6 * Math.min(1, pushing));
    while (p.honey >= 1) {
      p.honey -= 1;
      bead(sq, p);
    }
  }
}

function bead(sq, p) {
  if (drops.length >= MOST) return;
  const { rest } = sq;
  const nor = sq.g.attributes.normal.array;
  for (let k = 0; k < 60; k++) {
    const i = Math.floor(Math.random() * sq.N);
    const d = Math.hypot(rest[i * 3] - p.ax, rest[i * 3 + 1] - p.ay, rest[i * 3 + 2] - p.az);
    // round the rim of the dent, on a side and not on top
    if (d < p.r * 0.35 || d > p.r * 1.1 || Math.abs(nor[i * 3 + 1]) > 0.7) continue;
    if (sq.wax[i] > 0.3 && !sq.shell.gone[sq.shell.piece[i]]) continue; // sealed in under wax
    drops.push({ sq, i, r: rnd(0.045, 0.08), t: 0, fall: 0, v: 0, y: 0, x: 0, z: 0, top: 0, pool: 0 });
    return;
  }
}

export function updHoney(dt) {
  if (!drops.length) {
    beads.visible = threads.visible = false;
    return;
  }
  if (!stuff.envMap) giveStudioLight(beads);
  beads.visible = threads.visible = true;
  drops = drops.filter((d) => d.pool < 3.2 && (d.fall || d.sq.group.visible));
  for (let k = 0; k < MOST; k++) {
    const d = drops[k];
    box.rotation.set(0, 0, 0);
    if (!d) {
      box.scale.setScalar(0);
      box.updateMatrix();
      beads.setMatrixAt(k, box.matrix);
      threads.setMatrixAt(k, box.matrix);
      continue;
    }
    d.t += dt;
    const full = Math.min(1, d.t / GROW);
    if (d.fall < 0.5) {
      // still fed by the thread it hangs from
      const p = d.sq.g.attributes.position.array;
      const n = d.sq.g.attributes.normal.array;
      from.set(
        p[d.i * 3] + n[d.i * 3] * d.r * 0.5,
        p[d.i * 3 + 1] + n[d.i * 3 + 1] * d.r * 0.5,
        p[d.i * 3 + 2] + n[d.i * 3 + 2] * d.r * 0.5,
      );
      d.sq.mesh.localToWorld(from);
      d.x = from.x;
      d.z = from.z;
      d.top = from.y;
      if (!d.y || full < 1) d.y = from.y;
    } else d.top += (d.y - d.top) * Math.min(1, dt * 7);
    if (full === 1 && !d.pool) {
      // thick stuff: it starts at a crawl
      d.v = Math.min(1.9, d.v + (0.35 + d.fall * 5) * dt);
      d.y -= d.v * dt;
      d.fall += d.v * dt;
      if (d.y < FLOOR + d.r * 0.5) d.pool = 0.001;
    }
    if (d.pool) d.pool += dt;
    const flat = 1 - Math.exp(-d.pool * 5);
    const s = d.r * full * (d.pool > 2.6 ? Math.max(0, (3.2 - d.pool) / 0.6) : 1);
    const long = 1 + Math.min(0.55, d.v * 0.35) * (1 - flat);
    if (d.pool) d.y = FLOOR + 0.002;
    box.position.set(d.x, d.y, d.z);
    box.scale.set(s * (1 + 1.1 * flat), s * long * (1 - 0.86 * flat), s * (1 + 1.1 * flat));
    box.updateMatrix();
    beads.setMatrixAt(k, box.matrix);
    const length = Math.max(0, d.top - d.y);
    const thin = d.r * 0.34 * Math.exp(-length * 3.2) * (d.fall > 0.5 ? Math.max(0, 1 - (d.fall - 0.5) * 3) : 1);
    box.position.set(d.x, d.top, d.z);
    box.scale.set(thin, length, thin);
    if (length < 0.01 || thin < 0.001) box.scale.setScalar(0);
    box.updateMatrix();
    threads.setMatrixAt(k, box.matrix);
  }
  beads.instanceMatrix.needsUpdate = threads.instanceMatrix.needsUpdate = true;
}
