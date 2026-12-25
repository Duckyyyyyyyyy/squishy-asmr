// What some squishies have inside: pearls that pop, honey that runs out, lucky coins.
import { A } from '../audio/player.js';
import * as T from '../lib/three.js';
import { C, rnd } from '../lib/util.js';
import { clearHoney, oozeHoney, updHoney } from '../render/honey.js';
import { coin, spawn } from '../render/particles.js';

let owner = null;

/** @param {any} sq @param {any[]} presses @param {any[]} knocks taps of the spoon @param {number} dt */
export function treats(sq, presses, knocks, dt) {
  if (owner !== sq) {
    owner = sq;
    clearHoney();
  }
  const { def, pearls } = sq;
  if (pearls) {
    for (const p of presses) if (p.mode === 'poke' && p.t > 0.05 && !p.tried) popPearl(sq, p);
    for (const p of knocks) popPearl(sq, p);
  }
  if (def.ooze) {
    oozeHoney(sq, presses, dt);
    updHoney(dt);
  }
  if (def.coins)
    for (const p of presses) {
      if (p.mode !== 'squeeze' || p.t < 0.12 || p.tried) continue;
      p.tried = true;
      A.jingle(0.7);
      if (Math.random() < 0.4) throwCoins(sq, 1, 1); // now and then one hops out of the top
    }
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
