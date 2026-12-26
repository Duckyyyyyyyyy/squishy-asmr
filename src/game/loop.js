// One picture: read the fingers, move the toy, make the sounds, draw.
import { A } from '../audio/player.js';
import * as T from '../lib/three.js';
import { C, clamp } from '../lib/util.js';
import { updParts, updShells } from '../render/particles.js';
import { cam, holder, R, scene, shadow } from '../render/scene.js';
import { SQ } from '../toys/index.js';
import { emitPetal, updPetals } from '../render/petals.js';
import { KINDS, WAX } from '../toys/waxes.js';
import { drawMissing } from '../ui/portraits.js';
import { fillRing } from '../ui/ring.js';
import { burst, phaseName, updatePhase } from './phases.js';
import { treats } from './treats.js';
import { popBubble, updateBubbles } from './bubbles.js';
import { choice, pointers, stageState as S, TAP } from './state.js';
import { toast } from '../ui/toast.js';
import { burstOpen, watchBag } from './bag.js';
import { relaxFrame } from './relax.js';
import { select } from './select.js';
import { restTool } from '../render/tools.js';
import { onCrack } from './score.js';
import { cuts } from '../ui/input.js';

const STEP = 1 / 60; // the longest physics step; slower screens take several
const SPIN_FADE = 6.3; // how quickly a spin dies away, per second

let last = 0;
let lastPull = 0;
// what the sound player is told each frame
const heard = { press: 0, slide: 0, rise: 0, depth: 0, sqv: 0, dten: 0, hold: 0, brush: 0, pressing: false };

export function start() {
  last = performance.now();
  requestAnimationFrame(frame);
}

function frame(now) {
  if (window.__stop) return; // used by the test page
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!S.cur || dt <= 0) return;
  S.idle += dt;
  const def = SQ[choice.i];

  turnToy(def, now, dt);
  const { presses, brush, pull } = readFingers(def, dt);
  relaxFrame(dt);
  watchBag(bringOut);
  if (S.openBag) {
    S.openBag = false;
    burstOpen(bringOut);
  }
  if (!S.cur) return;
  const strain = Math.max(pull, buildPressure(def, dt));
  updatePhase(dt);
  shake();
  moveToy(presses, dt);
  crackWax(presses, dt);
  treats(S.cur, presses, events, dt);
  updParts(dt);
  updShells(dt);
  updPetals(dt);
  if (def.field !== undefined && S.cur.group.visible) blowTulips(presses, dt);
  placeShadow();
  playSounds(presses, brush, pull, dt);
  drawMissing();
  R.render(scene, cam);
}

function bringOut(i, gold) {
  if (gold) S.golden = i;
  select(i);
}

function turnToy(def, now, dt) {
  const dragging = [...pointers.values()].find((p) => p.rot);
  if (dragging) {
    // held still: forget the last flick, so letting go does not fling it
    if (now - dragging.time > 60) S.spin *= Math.exp(-dt * 30);
  } else {
    S.yaw += S.spin * dt;
    S.spin *= Math.exp(-SPIN_FADE * dt);
    if (def.yawLim && Math.abs(S.yaw - def.yaw) > def.yawLim) {
      S.yaw = clamp(S.yaw, def.yaw - def.yawLim, def.yaw + def.yawLim);
      S.spin = 0;
    }
  }
  if (S.idle > 4 && phaseName() !== 'dip') S.yaw += Math.sin(now / 1600) * 0.09 * dt; // a slow sway while nobody plays
  holder.rotation.set(S.pitch, S.yaw, 0);
}

const events = []; // knocks of the spoon this frame
// how long each kind of press takes to sink in, and how deep it goes
const SINK = { squeeze: [0.35, 1], poke: [0.15, 0.95], roll: [0.2, 0.62] };

function readFingers(def, dt) {
  events.length = 0;
  const presses = [];
  let brush = 0;
  let pull = 0;
  for (const [id, p] of pointers) {
    if (!p.sq || !p.on) continue;
    p.t += dt;
    // a knock that went on after the finger had left
    if (id === p && (p.t > TAP + 0.1 || p.sq !== S.cur)) {
      pointers.delete(id);
      continue;
    }
    if (p.mode === 'wax') {
      if (p.hit !== false) brush = Math.max(brush, paint(p, dt));
      continue;
    }
    if (p.mode === 'tap') {
      // the spoon comes down hard, dents, and is off again
      p.depth = (p.sq.waxAvg > 0.02 ? 0.12 : 0.26) * Math.max(0, Math.sin(Math.min(1, p.t / TAP) * Math.PI)) * p.force;
      if (!p.struck && p.t > TAP * 0.3) {
        p.struck = true;
        events.push(p);
      }
    } else if (p.mode === 'slice') p.depth = 0.05 * Math.min(1, p.t / 0.1);
    if (p.mode === 'tap' || p.mode === 'slice') {
      p.tx = p.dir.x * p.depth;
      p.ty = p.dir.y * p.depth;
      p.tz = p.dir.z * p.depth;
      presses.push(p);
      continue;
    }
    if (p.mode === 'roll') {
      const depth = def.depth * SINK.roll[1] * (1 - Math.exp(-p.t / SINK.roll[0]));
      p.depth = depth;
      for (const f of p.line) {
        if (!f.on) continue;
        f.depth = depth;
        f.tx = f.dir.x * depth;
        f.ty = f.dir.y * depth;
        f.tz = f.dir.z * depth;
        presses.push(f);
      }
      continue;
    }
    if (p.mode === 'stretch') pull = Math.max(pull, Math.hypot(p.tx, p.ty, p.tz) / 0.85);
    else {
      const [time, share] = SINK[p.mode] || [];
      p.depth = p.mode === 'pop' ? 0.06 : def.depth * share * (1 - Math.exp(-p.t / (time * (p.slow || 1)))) * p.force;
      p.tx = p.dir.x * p.depth;
      p.ty = p.dir.y * p.depth;
      p.tz = p.dir.z * p.depth;
    }
    presses.push(p);
  }
  return { presses, brush, pull };
}

function paint(p, dt) {
  const { cur } = S;
  const { c, a } = WAX[choice.wax];
  const col = C(c);
  const { rest, shell } = cur;
  // the first touch decides what the coat is made of
  if (!shell.layers.length || (!(cur.waxAvg > 0.01) && shell.kind !== KINDS[WAX[choice.wax].k])) {
    shell.layers = [];
    shell.setKind(WAX[choice.wax]);
    shell.addLayer(col);
  }
  for (let i = 0; i < cur.N; i++) {
    const dx = rest[i * 3] - p.ax;
    const dy = rest[i * 3 + 1] - p.ay;
    const dz = rest[i * 3 + 2] - p.az;
    const q = 1 - (dx * dx + dy * dy + dz * dz) * p.ir2;
    if (q > 0) cur.addWax(i, q * dt * 2.4, col, a);
  }
  const brush = Math.min(1, p.speed / (dt * 900)) + 0.15;
  p.speed = 0;
  return brush;
}

function buildPressure(def, dt) {
  if (phaseName() === 'popped') return 0;
  if (S.popHeld) {
    S.popPressure += dt / def.pop;
    if (S.popPressure >= 1) burst();
  } else S.popPressure = Math.max(0, S.popPressure - dt * 1.6);
  const p = S.popPressure;
  S.cur.inflate = p * p * 0.3 * def.infl;
  S.cur.kBoost = p > 0 ? 90 : 0;
  fillRing(p);
  return p;
}

// a toy about to pop trembles
function shake() {
  const amount = S.popHeld ? 0.03 * S.popPressure ** 2 : 0;
  holder.position.x = (Math.random() - 0.5) * amount;
  holder.position.z = (Math.random() - 0.5) * amount;
}

function moveToy(presses, dt) {
  const { cur } = S;
  holder.updateMatrixWorld(true);
  cur.sea?.carry(S.spin / 60, S.pitch, dt);
  if (!presses.length && !(cur.inflate > 0) && !cur.awake) return;
  const steps = Math.max(1, Math.ceil(dt / STEP));
  const out = { motion: 0, comp: 0 };
  let moving = 0;
  for (let k = 0; k < steps; k++) moving = cur.step(dt / steps, presses, out);
  cur.refresh();
  cur.awake = !!cur.sea || presses.length > 0 || cur.inflate > 0 || moving > 0.0004 || Math.abs(cur.sq) > 0.0005;
}

// some tools need a coat, or one that is hard; say so, once for each squishy
let told = '';
function tellWhy(tool) {
  const { cur } = S;
  const bare = !(cur.waxAvg > 0.02);
  if (!bare && !(tool === 'tap' && cur.shell.kind.film)) return;
  const now = `${cur.def.name} ${tool} ${bare}`;
  if (now === told) return;
  told = now;
  if (!bare) toast('Glue is too soft to crack. Stretch it to tear it', 3.2);
  else toast(tool === 'tap' ? 'Nothing to crack yet. Tap Coat, then dip it' : 'Nothing to cut yet. Tap Coat, then dip it', 3.2);
}

function crackWax(presses, dt) {
  const { cur } = S;
  const heardNow = [];
  for (const p of events) {
    const waxed = cur.waxAvg > 0.02;
    A.knock(waxed ? cur.shell : null);
    if (!waxed) cur.sqv += 1.1; // bare foam wobbles
    if (!cur.pearls) tellWhy('tap');
    if (!popBubble(cur, p, heardNow)) cur.shell.strike({ ...p, r: 0.3 }, heardNow);
  }
  for (const p of presses) if (p.mode === 'poke' && p.t < 0.12 && !p.burst2 && popBubble(cur, p, heardNow)) p.burst2 = true;
  if (cuts.length) tellWhy('slice');
  for (const c of cuts.splice(0)) cur.shell.slice(c.a, c.b, c.dir, heardNow);
  cur.shell.frame(dt, presses, heardNow);
  for (const [kind, size] of heardNow) {
    if (kind === 'crack') A.waxCrack(size, cur.shell);
    else A.waxBreak(cur.shell);
    onCrack(kind, cur.def.name);
  }
  updateBubbles(cur, dt);
  restTool(
    dt,
    [...pointers.values()].some(
      (p) => p.on && p.sq && (p.mode === 'roll' || p.mode === 'slice' || (p.mode === 'tap' && p.t < 0.6)),
    ),
  );
  cur.paintWax();
  // fur lies flat under wax
  if (cur.shells) {
    const furry = !(cur.waxAvg > 0.05);
    if (cur.shells[0].visible !== furry) for (const s of cur.shells) s.visible = furry;
  }
}

function blowTulips(presses, dt) {
  const { cur } = S;
  let wind = 0;
  for (const p of presses) {
    if (!p.grass) continue;
    wind = Math.max(wind, p.mode === 'squeeze' ? 0.55 + Math.min(0.45, (p.depth || 0) * 2) : 0.25);
    if (p.mode !== 'squeeze') continue;
    const sinking = Math.max(0, (p.depth - (p.pd || 0)) / dt);
    let petals = (p.burst || 0) + dt * (12 + Math.min(1.5, sinking) * 20);
    p.burst = 0;
    p.pd = p.depth;
    const flowers = cur.def.heads || [];
    while (flowers.length && Math.random() < petals) {
      const f = flowers[Math.floor(Math.random() * flowers.length)];
      emitPetal(cur.mesh.localToWorld(f.at.clone()), f.color);
      petals -= 1;
    }
  }
  const was = cur.wind || 0;
  cur.wind = was + (wind - was) * Math.min(1, dt * (wind > was ? 6 : 0.9));
  cur.time = (cur.time || 0) + dt;
  cur.cu.uStill.value = 1 - clamp((cur.waxAvg || 0) * 3, 0, 1);
  cur.cu.uBreeze.value.set(cur.wind, cur.time, cur.def.field);
}

// a toy with feet can sink a little below the floor while squeezed; keep the shadow under its lowest point
function placeShadow() {
  const { cur } = S;
  let floor = -0.86;
  if (cur.def.swell) {
    let low = 0;
    const a = cur.g.attributes.position.array;
    for (let i = 1; i < a.length; i += 3) if (a[i] < low) low = a[i];
    floor = Math.min(floor, low - 0.02);
  }
  shadow.position.y = floor;
  shadow.scale.setScalar(cur.group.visible ? (1 + cur.sq * 0.6) * cur.group.scale.x : 0.01);
}

// how fast the dents are deepening, how fast the finger slides, how fast it springs back
function playSounds(presses, brush, pull, dt) {
  const { cur } = S;
  let deepening = 0;
  let slide = 0;
  let depth = 0;
  for (const p of presses) {
    if (p.mode !== 'squeeze' && p.mode !== 'poke') continue;
    deepening += Math.max(0, (p.depth - (p.ld || 0)) / dt);
    p.ld = p.depth;
    depth = Math.max(depth, p.depth);
    slide += Math.max(0, (p.speed - (p.ls || 0)) / dt);
    p.ls = p.speed;
  }
  const pressing = presses.length > 0;
  heard.press = deepening + (pressing ? Math.max(0, cur.sqv) * 0.6 : 0);
  heard.slide = Math.min(1, slide / 700);
  heard.depth = Math.max(depth, cur.sq);
  heard.rise = Math.max(0, -cur.sqv);
  heard.sqv = cur.sqv;
  heard.pressing = heard.pet = pressing;
  heard.grass = presses.some((p) => p.grass) ? 1 : 0;
  heard.dten = Math.max(0, pull - lastPull);
  lastPull = pull;
  heard.hold = S.popHeld ? S.popPressure : 0;
  heard.brush = brush;
  heard.wax = cur.waxAvg || 0;
  heard.surge = cur.sea ? cur.sea.surge : 0;
  if (cur.sea) cur.sea.surge = 0;
  A.frame(heard, dt);
}
