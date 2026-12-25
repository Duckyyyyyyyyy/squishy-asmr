// Blind bags: a squishy sealed in a thick stripy ball. Crack enough of it away and what was inside jumps out.
import { A } from '../audio/player.js';
import * as T from '../lib/three.js';
import { C, rnd } from '../lib/util.js';
import { crumb, spawn } from '../render/particles.js';
import { SQ } from '../toys/index.js';
import { toast } from '../ui/toast.js';
import { count, score } from './score.js';
import { choice, stageState as S } from './state.js';

const PASTEL = ['#ffb3cb', '#fff0dc', '#a9dcff', '#c9b2ff', '#b4ecd2', '#ffd98a'];
let inside = -1;
let opened = false;

// what is in it: more likely something you have not had yet
export function fillBag() {
  const all = SQ.map((d, i) => ({ d, i })).filter(({ d }) => !d.hidden && !d.made);
  const fresh = all.filter(({ d }) => !score.bag?.[d.name]);
  const from = fresh.length && Math.random() < 0.8 ? fresh : all;
  inside = from[Math.floor(Math.random() * from.length)].i;
  opened = false;
  const start = Math.floor(Math.random() * PASTEL.length);
  const bag = SQ.find((d) => d.mystery);
  bag.skin.layers = Array.from({ length: 8 }, (_, k) => PASTEL[(start + (k >> 1)) % PASTEL.length]);
  return SQ.indexOf(bag);
}

/** once a frame; @param {(i: number, gold: boolean) => void} bringOut */
export function watchBag(bringOut) {
  const def = SQ[choice.i];
  if (!def.mystery || opened || inside < 0 || !S.cur?.group.visible) return;
  if (S.cur.shell.layers.length && S.cur.waxAvg > 0.8) return; // a fifth of it is off
  burstOpen(bringOut);
}
export function burstOpen(bringOut) {
  if (opened || inside < 0) return;
  opened = true;
  const { cur } = S;
  cur.group.updateMatrixWorld(true);
  cur.shedAll(1.6, true);
  const v = new T.Vector3();
  for (let k = 0; k < 90; k++) {
    v.set(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).normalize();
    const at = v.clone().multiplyScalar(0.55);
    const go = v.multiplyScalar(rnd(1, 2.8)).add(new T.Vector3(0, 1.6, 0));
    if (k % 2) spawn(at, go, C(PASTEL[k % PASTEL.length]), rnd(0.03, 0.06));
    else crumb(at, go, C(PASTEL[k % PASTEL.length]), rnd(0.02, 0.045));
  }
  A.reveal();
  const gold = Math.random() < 0.1;
  const { name } = SQ[inside];
  score.bag ??= {};
  count('bag', name);
  count('bags');
  setTimeout(() => {
    bringOut(inside, gold);
    toast(gold ? `Rare! A golden ${name}!` : `You got ${name}!`, 3);
  }, 260);
}
