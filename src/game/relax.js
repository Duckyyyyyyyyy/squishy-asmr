// Relax mode: the game plays itself, slowly and quietly, while the screen dims; then it fades out and stops.
import { A } from '../audio/player.js';
import * as T from '../lib/three.js';
import { rnd } from '../lib/util.js';
import { cam } from '../render/scene.js';
import { SQ } from '../toys/index.js';
import { needsFile } from '../toys/cache.js';
import { WAX } from '../toys/waxes.js';
import { phaseName, startDip } from './phases.js';
import { select } from './select.js';
import { choice, pointers, stageState as S } from './state.js';

const ID = 'relax';
let on = false;
let left = 0; // seconds until it stops
let wait = 0;
let hold = 0;
let step = 0;
let lock = null;
let was = null;

export const relaxing = () => on;

export async function startRelax(minutes) {
  on = true;
  left = minutes * 60;
  wait = 1.2;
  hold = step = 0;
  was = { wax: choice.wax, layers: choice.layers };
  pointers.clear();
  document.body.classList.add('relax');
  A.calm(1);
  try {
    lock = await navigator.wakeLock?.request('screen');
  } catch {}
}
export function stopRelax() {
  if (!on) return;
  on = false;
  letGo();
  Object.assign(choice, was);
  document.body.classList.remove('relax', 'late');
  A.calm(0);
  lock?.release?.().catch(() => {});
  lock = null;
}
function letGo() {
  const p = pointers.get(ID);
  if (!p) return;
  p.on = false;
  pointers.delete(ID);
  A.release(p.depth);
}

// a slow press somewhere on the side that faces you
function pressSomewhere() {
  const { cur } = S;
  const e = cur.mesh.matrixWorld.elements;
  const to = cam.position.clone().normalize();
  for (let tries = 0; tries < 60; tries++) {
    const i = Math.floor(Math.random() * cur.N) * 3;
    const n = cur.rn;
    const z = [0, 1, 2].map((k) => e[k] * n[i] + e[4 + k] * n[i + 1] + e[8 + k] * n[i + 2]);
    if (z[0] * to.x + z[1] * to.y + z[2] * to.z < 0.72) continue;
    const r = 0.52 * (SQ[choice.i].reach || 1);
    pointers.set(ID, {
      sq: cur,
      mode: 'squeeze',
      on: true,
      t: 0,
      depth: 0,
      speed: 0,
      r,
      ir2: 1 / (r * r),
      force: rnd(0.6, 0.9),
      slow: 2.6,
      ax: cur.rest[i],
      ay: cur.rest[i + 1],
      az: cur.rest[i + 2],
      dir: new T.Vector3(-n[i], -n[i + 1], -n[i + 2]).normalize(),
      tx: 0,
      ty: 0,
      tz: 0,
    });
    A.press(0.5, false);
    hold = rnd(1.6, 3.2);
    return;
  }
}

/** once a frame @param {number} dt */
export function relaxFrame(dt) {
  if (!on) return;
  left -= dt;
  if (left <= 0) return stopRelax();
  document.body.classList.toggle('late', left < 60);
  A.calm(left < 60 ? Math.max(0.02, left / 60) : 1);
  S.yaw += dt * 0.05;
  if (phaseName() !== 'play') return;
  if (hold > 0) {
    hold -= dt;
    if (hold <= 0) {
      letGo();
      wait = rnd(0.9, 2.4);
    }
    return;
  }
  wait -= dt;
  if (wait > 0) return;
  step++;
  // a few plain squeezes, a coat, a long time cracking it, then on to the next squishy
  if (step === 5) {
    const soft = WAX.map((w, i) => ({ w, i })).filter(({ w }) => w.k === 'wax' && !w.after);
    choice.wax = soft[Math.floor(Math.random() * soft.length)].i;
    choice.layers = 2 + Math.floor(Math.random() * 5);
    startDip();
  } else if (step === 24) {
    S.cur.shedAll(0.5);
    A.peel();
    wait = 4;
  } else if (step > 26) {
    step = 0;
    wait = 2;
    const others = SQ.map((d, i) => ({ d, i })).filter(({ d, i }) => !d.hidden && i !== choice.i);
    const ready = others.filter(({ d }) => !needsFile(d));
    const from = ready.length && Math.random() < 0.5 ? ready : others;
    select(from[Math.floor(Math.random() * from.length)].i);
  } else pressSomewhere();
}
