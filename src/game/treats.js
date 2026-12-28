// What some squishies have inside: pearls that pop, honey that runs out, lucky coins.
import { A } from '../audio/player.js';
import * as T from '../lib/three.js';
import { C, rnd } from '../lib/util.js';
import { clearHoney, oozeHoney, updHoney } from '../render/honey.js';
import { coin, spawn } from '../render/particles.js';
import { emitPetal } from '../render/petals.js';
import { clearWisps, updWisps, wisp } from '../render/wisps.js';

let owner = null;

/** @param {any} sq @param {any[]} presses @param {any[]} knocks taps of the spoon @param {number} dt */
export function treats(sq, presses, knocks, dt) {
  if (owner !== sq) {
    owner = sq;
    clearHoney();
    clearWisps();
  }
  const { def, pearls } = sq;
  if (pearls) {
    for (const p of presses) if (p.mode === 'poke' && !p.tried) popPearl(sq, p);
    for (const p of knocks) popPearl(sq, p);
  }
  if (def.ooze) {
    oozeHoney(sq, presses, dt);
    updHoney(dt);
  }
  if (def.wisps) {
    // steam rises all the time and puffs when squeezed; stars jump out from under the finger
    const steam = def.wisps === 'steam';
    const asleep = def.wisps === 'zzz';
    const calm = sq.group.visible && !(sq.waxAvg > 0.3);
    due += dt * (!calm ? 0 : steam ? 4.5 : asleep ? 1.1 : 0);
    if (!asleep) for (const p of presses) due += pushed(p) * (steam ? 6 : 15);
    for (; due >= 1; due--) wisp(def.wisps, def.wispsAt ? spot(sq, def.wispsAt) : onTop(sq, steam ? 0 : 0.06));
    updWisps(dt);
  }
  if (def.petals)
    for (const p of presses) {
      p.petal = (p.petal || 0) + pushed(p) * 9;
      for (; p.petal >= 1; p.petal--) emitPetal(onTop(sq, 0.04), C(def.petals[Math.floor(Math.random() * def.petals.length)]));
    }
  if (def.coins)
    for (const p of presses) {
      if (p.mode !== 'squeeze' || p.t < 0.12 || p.tried) continue;
      p.tried = true;
      A.jingle(0.7);
      if (Math.random() < 0.4) throwCoins(sq, 1, 1); // now and then one hops out of the top
    }
}

let due = 0;
// how much deeper this press went since the last picture, 0 to 1 over a whole squeeze
function pushed(p) {
  if (p.mode === 'pop' || p.mode === 'slice') return 0;
  const now = p.mode === 'stretch' ? Math.hypot(p.tx, p.ty, p.tz) * 0.5 : p.depth;
  const by = Math.max(0, now - (p.was || 0));
  p.was = Math.max(p.was || 0, now);
  return by * 4;
}
// a fixed place, as parts of the toy's box
function spot(sq, [x, y, z]) {
  const { min, max } = sq.g.boundingBox || (sq.g.computeBoundingBox(), sq.g.boundingBox);
  const at = new T.Vector3(min.x + x * (max.x - min.x), min.y + y * (max.y - min.y), min.z + z * (max.z - min.z));
  return sq.mesh.localToWorld(at);
}
// a random place on the upper side of the toy, in the world
function onTop(sq, lift) {
  const p = sq.g.attributes.position.array;
  const n = sq.g.attributes.normal.array;
  let i = 0;
  for (let k = 0; k < 30; k++) {
    i = Math.floor(Math.random() * sq.N) * 3;
    if (n[i + 1] > 0.7) break;
  }
  return sq.mesh.localToWorld(new T.Vector3(p[i], p[i + 1] + lift, p[i + 2]));
}

function popPearl(sq, p) {
  p.tried = true;
  const hit = sq.pearls.hit(p);
  if (!hit) return;
  sq.awake = true;
  A.pearl(hit.r);
  // a splash of syrup on the wall
  const at = sq.mesh.localToWorld(new T.Vector3(p.ax, p.ay, p.az));
  const out = p.dir.clone().negate().transformDirection(sq.mesh.matrixWorld);
  for (let k = 0; k < 7; k++)
    spawn(
      at.clone(),
      out
        .clone()
        .multiplyScalar(rnd(0.3, 1))
        .add(new T.Vector3(rnd(-0.6, 0.6), rnd(0.2, 1.1), rnd(-0.6, 0.6))),
      C(k % 2 ? '#6b3a22' : '#c98a55'),
      rnd(0.02, 0.04),
    );
}

/** @param {any} sq @param {number} many @param {number} boost */
export function throwCoins(sq, many, boost) {
  const box = sq.g.boundingBox || (sq.g.computeBoundingBox(), sq.g.boundingBox);
  for (let k = 0; k < many; k++) {
    const at = sq.mesh.localToWorld(new T.Vector3(rnd(-0.3, 0.3), box.max.y * rnd(0.7, 0.95), 0));
    coin(at, new T.Vector3(rnd(-0.8, 0.8) * boost, rnd(1.6, 2.8) * boost, rnd(0.1, 0.9) * boost));
  }
}
