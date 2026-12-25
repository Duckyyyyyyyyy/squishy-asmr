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
import { WAX } from '../toys/waxes.js';
import { hideRing } from '../ui/ring.js';
import { choice, pointers, stageState as S } from './state.js';

const APPEAR = 0.7;
const GONE = 1.5;

const phases = {
  // springs in with a little overshoot; it can already be touched
  appear: {
    touch: true,
    update(t) {
      const k = Math.min(1, t / APPEAR);
      S.cur.group.scale.setScalar(k >= 1 ? 1 : Math.max(0.01, 1 + Math.exp(-6 * k) * Math.sin(16 * k - Math.PI / 2)));
      if (k >= 1) go('play');
    },
    leave: () => S.cur.group.scale.setScalar(1),
  },

  play: { touch: true },

  // the pot rises, the toy sinks in and comes up coated, the pot goes away
  dip: {
    enter(dip) {
      dip.sounded = dip.melted = false;
      dip.col = C(WAX[choice.wax].c);
      dip.a = WAX[choice.wax].a;
      S.cur.dipped.fill(0);
      pot.userData.liquid.color.copy(dip.col);
      pot.visible = true;
    },
    update(t, dt, dip) {
      pot.position.y =
        t < 0.45 ? -5 + 3.45 * ease(t / 0.45) : t < 2.1 ? -1.55 : -1.55 - 3.45 * ease(Math.min(1, (t - 2.1) / 0.4));
      holder.position.y =
        t < 0.45
          ? 0
          : t < 1.15
            ? -1.95 * ease((t - 0.45) / 0.7)
            : t < 1.4
              ? -1.95
              : t < 2.1
                ? -1.95 + 1.95 * ease((t - 1.4) / 0.7)
                : 0;
      if (t > 0.5 && !dip.sounded) {
        dip.sounded = true;
        A.dip();
      }
      shadow.material.opacity = 1 - clamp((t < 1.2 ? t : 2.5 - t) * 3, 0, 1);
      // hot wax melts what was there before: the coat is whole again, and will crack along new lines
      if (t > 1.2 && !dip.melted) {
        dip.melted = true;
        S.cur.shell.cut();
        S.cur.waxDirty = true;
      }
      if (t > 0.45 && t < 1.5) coatBelowWax(dip);
      if (t > 2.5) go('play');
    },
    leave() {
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
  phases[now.name].leave?.();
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
      cur.addWax(i, 1, dip.col, dip.a);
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
