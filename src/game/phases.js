// The toy is always in exactly one phase. Each phase has its own clock and its own code, so an animation
// can be changed without touching the others.
//
//   appear -> play -> dip    -> play
//                  -> popped -> appear
import { A } from '../audio/player.js';
import { C, clamp, ease, rnd, tmpC } from '../lib/util.js';
import * as T from '../lib/three.js';
import { spawn } from '../render/particles.js';
import { holder, pot, shadow } from '../render/scene.js';
import { SQ } from '../toys/index.js';
import { KINDS, WAX } from '../toys/waxes.js';
import { clearBubbles, growBubbles } from './bubbles.js';
import { tellLayers } from '../ui/toast.js';
import { hideRing } from '../ui/ring.js';
import { throwCoins } from './treats.js';
import { count } from './score.js';
import { choice, pointers, stageState as S } from './state.js';

const APPEAR = 0.7;
const GONE = 1.5;
const BOB = 0.26; // seconds for each extra layer

const phases = {
  // springs in with a little overshoot; it can already be touched
  appear: {
    touch: true,
    enter() {
      S.cur.putOnSkin();
      if (S.golden !== choice.i) return;
      // a rare find from a blind bag comes in gold
      S.golden = -1;
      const gold = WAX.find((w) => w.n === 'Gold');
      S.cur.shell.layers = [];
      S.cur.shell.clear();
      S.cur.shell.setKind(gold);
      for (let k = 0; k < 2; k++) S.cur.addCoat(C(gold.c), gold.a);
    },
    update(t) {
      const k = Math.min(1, t / APPEAR);
      S.cur.group.scale.setScalar(k >= 1 ? 1 : Math.max(0.01, 1 + Math.exp(-6 * k) * Math.sin(16 * k - Math.PI / 2)));
      if (k >= 1) go('play');
    },
    leave: () => S.cur.group.scale.setScalar(1),
  },

  play: { touch: true },

  // the pot rises, the toy sinks in and comes up coated, bobbing once more for every extra layer; then the pot goes away
  dip: {
    enter(dip) {
      const w = WAX[choice.wax];
      dip.sounded = dip.melted = false;
      dip.w = w;
      dip.col = C(w.c);
      dip.left = choice.layers;
      dip.bobs = Math.max(0, choice.layers - 1) * BOB;
      S.cur.dipped.fill(0);
      clearBubbles(S.cur);
      pot.userData.liquid.color.copy(dip.col);
      pot.userData.liquid.roughness = KINDS[w.k].rough;
      pot.visible = true;
    },
    update(t, dt, dip) {
      const up = 1.4 + dip.bobs; // when it starts to come out
      const away = up + 0.7;
      pot.position.y =
        t < 0.45 ? -5 + 3.45 * ease(t / 0.45) : t < away ? -1.55 : -1.55 - 3.45 * ease(Math.min(1, (t - away) / 0.4));
      holder.position.y =
        t < 0.45
          ? 0
          : t < 1.15
            ? -1.95 * ease((t - 0.45) / 0.7)
            : t < up
              ? -1.95 + (t > 1.3 ? 0.7 * Math.abs(Math.sin(((t - 1.3) / BOB) * Math.PI)) : 0)
              : t < away
                ? -1.95 + 1.95 * ease((t - up) / 0.7)
                : 0;
      if (t > 0.5 && !dip.sounded) {
        dip.sounded = true;
        A.dip();
      }
      shadow.material.opacity = 1 - clamp((t < 1.2 ? t : away + 0.4 - t) * 3, 0, 1);
      // a hot coat melts into what was there before: it is whole again, and one layer thicker
      if (t > 1.2 && !dip.melted) {
        dip.melted = true;
        const { shell } = S.cur;
        if (shell.kind !== KINDS[dip.w.k] || !(S.cur.waxAvg > 0.3)) shell.layers = [];
        shell.clear();
        shell.setKind(dip.w);
      }
      if (dip.melted && dip.left && t > 1.25 + (choice.layers - dip.left) * BOB) {
        dip.left--;
        S.cur.addCoat(dip.col, dip.w.a);
        if (dip.left < choice.layers - 1) A.splash();
        tellLayers(S.cur.shell.layers.length);
      }
      if (t > 0.45 && !dip.melted) coatBelowWax(dip);
      if (t > away + 0.4) go('play');
    },
    leave(dip) {
      // cut short: it still gets every layer it was promised
      if (dip.w) {
        if (!dip.melted) {
          S.cur.shell.clear();
          S.cur.shell.setKind(dip.w);
          S.cur.shell.layers = [];
        }
        while (dip.left-- > 0) S.cur.addCoat(dip.col, dip.w.a);
        S.cur.paintWax();
        growBubbles(S.cur);
      }
      pot.visible = false;
      holder.position.y = 0;
      shadow.material.opacity = 1;
    },
  },

  // burst: nothing there for a moment, then a fresh one springs in
  popped: {
    enter: () => (S.cur.group.visible = false),
    update(t) {
      if (t < GONE) return;
      go('appear');
      A.boing();
    },
    leave() {
      S.cur.reset();
      S.cur.group.visible = true;
    },
  },
};

const now = { name: 'play', t: 0, data: {} };

export const phaseName = () => now.name;
export const canTouch = () => !!phases[now.name].touch;

export function go(name) {
  phases[now.name].leave?.(now.data);
  now.name = name;
  now.t = 0;
  now.data = {};
  phases[name].enter?.(now.data);
}

export function updatePhase(dt) {
  now.t += dt;
  phases[now.name].update?.(now.t, dt, now.data);
}

// every point that is under the surface of the wax gets a coat
function coatBelowWax(dip) {
  const { cur } = S;
  holder.updateMatrixWorld(true);
  const e = cur.mesh.matrixWorld.elements;
  const p = cur.g.attributes.position.array;
  const level = pot.position.y + 0.45;
  for (let i = 0; i < cur.N; i++) {
    if (cur.dipped[i]) continue;
    const y = e[1] * p[i * 3] + e[5] * p[i * 3 + 1] + e[9] * p[i * 3 + 2] + e[13];
    if (y < level) {
      cur.dipped[i] = 1;
      cur.addWax(i, 1, dip.col, dip.w.a);
    }
  }
}

export function startDip() {
  if (!S.cur || !canTouch()) return;
  releaseAll();
  go('dip');
}

export function releaseAll() {
  for (const p of pointers.values()) if (p.sq) p.on = false;
  pointers.clear();
  S.popHeld = false;
  hideRing();
}

export function burst() {
  const sq = S.cur;
  if (SQ[choice.i].mystery) {
    S.popPressure = 0;
    releaseAll();
    S.openBag = true;
    return;
  }
  count('popped', sq.def.name);
  const waxed = sq.waxAvg > 0.05;
  const col = sq.g.attributes.color.array;
  const plain = sq.def.nmap || sq.def.swell;
  A.pop(waxed);
  try {
    navigator.vibrate?.(30);
  } catch {}
  for (let k = 0; k < 110; k++) {
    const i = Math.floor(Math.random() * sq.N);
    const c = plain ? C(sq.def.sw[k % 2]) : tmpC.setRGB(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]).clone();
    if (waxed && k % 3) sq.shell.crumbAt(i, rnd(1.2, 3), 1.8);
    else spawnFrom(sq, i, c, rnd(0.05, 0.13) * (SQ[choice.i].snd === 'snow' ? 0.6 : 1), 2.2);
  }
  if (sq.def.coins) {
    throwCoins(sq, 28, 1.25);
    A.jingle(1);
  }
  clearBubbles(sq);
  if (waxed) sq.shedAll(2, true);
  S.popPressure = 0;
  S.popHeld = false;
  hideRing();
  for (const [id, p] of pointers)
    if (p.sq) {
      p.on = false;
      pointers.delete(id);
    }
  go('popped');
}

function spawnFrom(sq, i, col, size, boost) {
  const p = sq.g.attributes.position.array;
  const n = sq.g.attributes.normal.array;
  const at = new T.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
  sq.mesh.localToWorld(at);
  const out = new T.Vector3(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]).transformDirection(sq.mesh.matrixWorld);
  out.multiplyScalar(rnd(0.6, 1.6) * boost).add(new T.Vector3(rnd(-0.5, 0.5), rnd(0.4, 1.4) * boost, rnd(-0.5, 0.5)));
  spawn(at, out, col, size);
}
