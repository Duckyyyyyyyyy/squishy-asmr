import * as T from '../lib/three.js';
import { C, clamp, rnd, tmpC } from '../lib/util.js';
import { scene, shadowMap } from './scene.js';

// particles
const PMAX = 320,
  parts = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.45 }), PMAX);
parts.instanceMatrix.setUsage(T.DynamicDrawUsage);
parts.frustumCulled = false;
scene.add(parts);
const PS = [],
  dummy = new T.Object3D();
for (let i = 0; i < PMAX; i++) {
  PS.push({ life: 0 });
  parts.setColorAt(i, tmpC.setRGB(1, 1, 1));
  dummy.scale.setScalar(0);
  dummy.updateMatrix();
  parts.setMatrixAt(i, dummy.matrix);
}
let pNext = 0;
// Solid pieces of wax that come off the squishy: each tips over as it lets go, tumbles, bounces and settles flat.
const FLOOR = -0.86;
const SHELLS = [];
const blob = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const Y = new T.Vector3(0, 1, 0);
const up = new T.Vector3();
const axis = new T.Vector3();
const spin = new T.Quaternion();
function removeShell(k) {
  const [o] = SHELLS.splice(k, 1);
  scene.remove(o.m, o.sh);
  o.m.geometry.dispose();
  o.m.material.dispose();
  o.sh.material.dispose();
}
/**
 * Let go of a sheet of wax. It is given where it is now, in the world, standing on its own axes.
 * @param {T.Mesh} m @param {T.Vector3} dir the way it faces @param {number} boost
 * @param {{ at: () => T.Vector3, on: T.Object3D } | null} [foot] where it still holds on to the toy for a moment
 */
function shell(m, dir, boost, foot = null) {
  if (SHELLS.length >= 48) removeShell(0);
  const g = m.geometry;
  const at = m.position;
  const turn = m.quaternion;
  g.computeBoundingBox();
  const sh = new T.Mesh(blob, new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, opacity: 0 }));
  scene.add(m, sh);
  // away from the toy, never back through it
  const out = new T.Vector3(at.x, 0, at.z).normalize();
  const v = dir.clone().multiplyScalar(rnd(0.35, 0.7) * boost);
  v.addScaledVector(out, rnd(0.25, 0.55) * boost);
  v.y += rnd(0, 0.5) * boost * (0.4 + Math.max(0, dir.y));
  // the top edge tips outwards first
  const av = Y.clone()
    .cross(out)
    .multiplyScalar(rnd(1.5, 4.5) * boost);
  av.add(new T.Vector3(rnd(-1.5, 1.5), rnd(-1.5, 1.5), rnd(-1.5, 1.5)));
  const half = g.boundingBox.getSize(new T.Vector3()).multiplyScalar(0.5);
  const o = { m, sh, v, av, half, life: rnd(3.4, 5), rest: false, hang: null };
  if (foot) {
    // a sheet facing up lifts towards the front; the others swing out from the top
    const over = Y.clone().cross(dir.y > 0.8 || dir.y < -0.8 ? out : dir);
    const most = rnd(0.35, 0.95);
    const time = rnd(0.25, 0.8);
    o.hang = { ...foot, t: 0, time, most, over: over.normalize(), arm: at.clone().sub(foot.at()), turn: turn.clone() };
    v.copy(dir)
      .multiplyScalar(0.25 * boost)
      .addScaledVector(out, 0.25);
    av.copy(o.hang.over).multiplyScalar(rnd(1.2, 2.6));
  }
  SHELLS.push(o);
}
function updShells(dt) {
  for (let k = SHELLS.length - 1; k >= 0; k--) {
    const o = SHELLS[k];
    const { m, v, av, half } = o;
    o.life -= dt;
    const frost = m.material.userData.frost;
    frost.value = Math.min(1, frost.value + dt * 3); // off the toy, wax is white all through
    if (o.life <= 0) {
      removeShell(k);
      continue;
    }
    const size = Math.min(1, o.life / 0.4);
    if (size < 1) m.scale.setScalar(size);
    // its shadow gathers under it as it comes down
    const high = clamp((m.position.y - FLOOR) / 0.8, 0, 1);
    o.sh.position.set(m.position.x, FLOOR + 0.002, m.position.z);
    o.sh.scale.set((half.x * 3 + 0.05 + high * 0.3) * size, 1, (half.z * 3 + 0.05 + high * 0.3) * size);
    o.sh.material.opacity = (1 - high) ** 2;
    if (o.rest) continue;
    if (o.hang) {
      const h = o.hang;
      h.t += dt;
      const k = Math.min(1, h.t / h.time);
      spin.setFromAxisAngle(h.over, h.most * k * k * (1 + 0.15 * Math.sin(h.t * 26) * (1 - k)));
      m.quaternion.multiplyQuaternions(spin, h.turn);
      m.position.copy(h.arm).applyQuaternion(spin).add(h.at());
      if (k < 1 && h.on.visible) continue;
      o.hang = null;
    }
    v.y -= 7.5 * dt;
    m.position.addScaledVector(v, dt);
    const turning = av.length();
    if (turning > 1e-4) m.quaternion.premultiply(spin.setFromAxisAngle(axis.copy(av).divideScalar(turning), turning * dt));
    // how far down it reaches, the way it is turned now
    const e = new T.Matrix4().makeRotationFromQuaternion(m.quaternion).elements;
    const low = Math.abs(e[1]) * half.x + Math.abs(e[5]) * half.y + Math.abs(e[9]) * half.z;
    if (m.position.y - low > FLOOR) continue;
    m.position.y = FLOOR + low;
    if (v.y < 0) v.y *= -0.28;
    v.x *= 0.7;
    v.z *= 0.7;
    // topples onto whichever side is nearer to flat
    up.set(e[4], e[5], e[6]);
    if (up.y < 0) up.negate();
    axis.crossVectors(up, Y);
    const tilt = Math.asin(Math.min(1, axis.length()));
    av.multiplyScalar(0.72).addScaledVector(axis.normalize(), Math.min(tilt, 0.6) * 3.2);
    if (tilt < 0.06 && v.length() < 0.35) {
      m.quaternion.premultiply(spin.setFromAxisAngle(axis, tilt));
      m.position.y = FLOOR + half.y;
      o.rest = true;
    }
  }
}
// crumbs: small crooked chips of wax
const CMAX = 160;
const chipShape = (() => {
  const g = new T.CylinderGeometry(1, 0.86, 0.42, 5, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const r = Math.hypot(p.getX(i), p.getZ(i)) < 0.1 ? 1 : 0.8 + 0.35 * Math.sin(a * 2 + 1) + 0.2 * Math.sin(a * 3);
    p.setXYZ(i, p.getX(i) * r * 1.25, p.getY(i) + 0.12 * Math.sin(a * 2), p.getZ(i) * r * 0.8);
  }
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
})();
const chips = new T.InstancedMesh(chipShape, new T.MeshStandardMaterial({ roughness: 0.45, side: T.DoubleSide }), CMAX);
chips.instanceMatrix.setUsage(T.DynamicDrawUsage);
chips.frustumCulled = false;
scene.add(chips);
const CS = Array.from({ length: CMAX }, () => ({ life: 0 }));
let cNext = 0;
for (let i = 0; i < CMAX; i++) {
  chips.setColorAt(i, tmpC.setRGB(1, 1, 1));
  chips.setMatrixAt(i, dummy.matrix);
}
/** @param {T.Vector3} pos @param {T.Vector3} vel @param {T.Color} col @param {number} s */
function crumb(pos, vel, col, s) {
  toss(CS[cNext], pos, vel, s);
  chips.setColorAt(cNext, col);
  chips.instanceColor.needsUpdate = true;
  cNext = (cNext + 1) % CMAX;
}
function toss(p, pos, vel, s) {
  p.p = pos.clone();
  p.v = vel;
  p.life = rnd(1.6, 2.6);
  p.s = s;
  p.r = new T.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6));
  p.av = new T.Vector3(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8));
}
function spawn(pos, vel, col, s) {
  toss(PS[pNext], pos, vel, s);
  parts.setColorAt(pNext, col);
  parts.instanceColor.needsUpdate = true;
  pNext = (pNext + 1) % PMAX;
}
function fly(list, mesh, dt, w, h, d) {
  let any = false;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (p.life <= 0) continue;
    any = true;
    p.life -= dt;
    p.v.y -= 7 * dt;
    p.p.addScaledVector(p.v, dt);
    if (p.p.y < FLOOR) {
      p.p.y = FLOOR;
      p.v.y *= -0.25;
      p.v.x *= 0.6;
      p.v.z *= 0.6;
      p.av.multiplyScalar(0.5);
    }
    p.r.x += p.av.x * dt;
    p.r.y += p.av.y * dt;
    p.r.z += p.av.z * dt;
    const k = p.life <= 0 ? 0 : Math.min(1, p.life / 0.5) * p.s;
    dummy.position.copy(p.p);
    dummy.rotation.copy(p.r);
    dummy.scale.set(k * w, k * h, k * d);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  if (any) mesh.instanceMatrix.needsUpdate = true;
}
// lucky coins
const COINS = 48;
const coins = new T.InstancedMesh(
  new T.CylinderGeometry(1, 1, 0.24, 20),
  new T.MeshStandardMaterial({
    color: C('#ffbe2e'),
    metalness: 0.55,
    roughness: 0.25,
    emissive: C('#c98a10'),
    emissiveIntensity: 0.35,
  }),
  COINS,
);
coins.instanceMatrix.setUsage(T.DynamicDrawUsage);
coins.frustumCulled = false;
scene.add(coins);
const GS = Array.from({ length: COINS }, () => ({ life: 0 }));
dummy.scale.setScalar(0);
dummy.updateMatrix();
for (let i = 0; i < COINS; i++) coins.setMatrixAt(i, dummy.matrix);
let gNext = 0;
/** @param {T.Vector3} pos @param {T.Vector3} vel */
function coin(pos, vel) {
  toss(GS[gNext], pos, vel, rnd(0.06, 0.085));
  gNext = (gNext + 1) % COINS;
}
function updParts(dt) {
  fly(GS, coins, dt, 1, 1, 1);
  fly(PS, parts, dt, 1, 0.8, 0.85);
  fly(CS, chips, dt, 1, 1, 1);
}

export { coin, crumb, dummy, shell, spawn, updShells, updParts };
