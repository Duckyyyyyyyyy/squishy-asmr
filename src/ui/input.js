// Fingers and mouse: on the toy they press, poke, pull, wax or pop it; beside it they turn it.
import { A } from '../audio/player.js';
import { canTouch } from '../game/phases.js';
import { count, score } from '../game/score.js';
import { choice, pointers, stageState as S, TAP } from '../game/state.js';
import { touched } from '../game/visits.js';
import * as T from '../lib/three.js';
import { clamp } from '../lib/util.js';
import { cam, cv } from '../render/scene.js';
import { showTool } from '../render/tools.js';
import { SQ } from '../toys/index.js';
import { hideRing, placeRing, showRing } from './ring.js';
import { markHintUsed } from './shelf.js';

const RADIUS = { squeeze: 0.52, poke: 0.2, stretch: 0.52, wax: 0.3, pop: 0.3, tap: 0.19, roll: 0.3, slice: 0.12 };
const PIN = [-2, -1, 0, 1, 2]; // where along the rolling pin it presses
const CLOSE = 0.045 ** 2; // how near a point has to be to one of those
/** cuts made since the last picture */
export const cuts = [];
const TURN = 0.012; // radians for each pixel dragged
const TILT = 0.01;
const OVER = [-1.95, 1.25]; // how far it tilts: right over, to see and press its underside, and down to look at its top
const NEAR = 24; // pixels: a tap that only just misses the toy still counts

const ray = new T.Raycaster();
const ndc = new T.Vector2();

function setRay(e) {
  const r = cv.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, cam);
}

function hitToy(e) {
  const { cur } = S;
  if (!cur || !cur.group.visible) return null;
  setRay(e);
  cur.g.computeBoundingSphere();
  return ray.intersectObject(cur.mesh, false)[0] || null;
}

// For a press: a fingertip is wide, and loose wax stands out past the edge of the toy. So when the spot itself is empty,
// look a little further in, towards the middle of the toy.
function pressToy(e) {
  const hit = hitToy(e);
  const { cur } = S;
  if (hit || !cur || !cur.group.visible) return hit;
  const r = cv.getBoundingClientRect();
  const mid = cur.mesh.localToWorld(cur.g.boundingSphere.center.clone()).project(cam);
  const dx = r.left + ((mid.x + 1) / 2) * r.width - e.clientX;
  const dy = r.top + ((1 - mid.y) / 2) * r.height - e.clientY;
  const l = Math.hypot(dx, dy) || 1;
  for (const by of [NEAR / 2, NEAR]) {
    const near = hitToy({ clientX: e.clientX + (dx / l) * by, clientY: e.clientY + (dy / l) * by });
    if (near) return near;
  }
  return null;
}

// where on the resting shape a hit is, and which way is in
function anchor(hit) {
  const { mesh, d, rn } = S.cur;
  const l = mesh.worldToLocal(hit.point.clone());
  const n = new T.Vector3();
  let dx = 0;
  let dy = 0;
  let dz = 0;
  for (const j of [hit.face.a, hit.face.b, hit.face.c]) {
    dx += d[j * 3];
    dy += d[j * 3 + 1];
    dz += d[j * 3 + 2];
    n.x += rn[j * 3];
    n.y += rn[j * 3 + 1];
    n.z += rn[j * 3 + 2];
  }
  return { ax: l.x - dx / 3, ay: l.y - dy / 3, az: l.z - dz / 3, dir: n.normalize().negate() };
}

// the rolling pin lies across the screen; it presses wherever it touches the toy
function layPin(e, p) {
  const w = cv.getBoundingClientRect().height * 0.085;
  const { cur } = S;
  const pos = cur.g.attributes.position.array;
  const { rest, rn, N } = cur;
  const back = cur.mesh.matrixWorld.clone().invert();
  const from = new T.Vector3();
  const to = new T.Vector3();
  // five rays at once: for each, the first point of the toy close to it (testing every triangle five times is too slow)
  const rays = PIN.map((k) => {
    setRay({ clientX: e.clientX + k * w, clientY: e.clientY });
    from.copy(ray.ray.origin).applyMatrix4(back);
    to.copy(ray.ray.direction).transformDirection(back);
    return [from.x, from.y, from.z, to.x, to.y, to.z, 1e9, -1];
  });
  for (let i = 0; i < N; i++) {
    const j = i * 3;
    for (const r of rays) {
      const x = pos[j] - r[0];
      const y = pos[j + 1] - r[1];
      const z = pos[j + 2] - r[2];
      const far = x * r[3] + y * r[4] + z * r[5];
      if (far < r[6] && x * x + y * y + z * z - far * far < CLOSE) {
        r[6] = far;
        r[7] = i;
      }
    }
  }
  rays.forEach((r, k) => {
    const f = p.line[k];
    const j = r[7] * 3;
    f.on = j >= 0;
    if (!f.on) return;
    f.ax = rest[j];
    f.ay = rest[j + 1];
    f.az = rest[j + 2];
    f.dir = new T.Vector3(-rn[j], -rn[j + 1], -rn[j + 2]).normalize();
  });
}
function holdTool(p, dx, dy) {
  if (p.mode === 'tap' || p.mode === 'roll' || p.mode === 'slice')
    showTool(p.mode, p.point, p.normal, p.mode === 'roll' ? 0.01 : 0.02, { x: dx, y: dy });
}

function limitYaw(def) {
  if (def.yawLim) S.yaw = clamp(S.yaw, def.yaw - def.yawLim, def.yaw + def.yawLim);
}

function down(e) {
  if (!S.started) return;
  e.preventDefault();
  A.init();
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {}
  S.idle = 0;
  const hit = canTouch() ? pressToy(e) : null;
  if (!hit) {
    S.spin = 0;
    pointers.set(e.pointerId, { rot: true, x: e.clientX, y: e.clientY, time: e.timeStamp });
    return;
  }
  markHintUsed();
  touched();
  const def = SQ[choice.i];
  if (!score.seen[def.name]) count('seen', def.name);
  const { mode } = choice;
  let r = RADIUS[mode];
  if (mode === 'squeeze' || mode === 'pop') r *= def.reach || 1;
  if (mode === 'stretch') r = def.tug || r;
  /** @type {any} */
  const p = {
    sq: S.cur,
    mode,
    on: true,
    t: 0,
    depth: 0,
    speed: 0,
    lx: e.clientX,
    ly: e.clientY,
    r,
    ir2: 1 / (r * r),
    force: e.pointerType === 'pen' && e.pressure > 0 ? 0.5 + e.pressure : 1,
    ...anchor(hit),
    tx: 0,
    ty: 0,
    tz: 0,
    start: hit.point.clone(),
    plane: new T.Plane().setFromNormalAndCoplanarPoint(cam.getWorldDirection(new T.Vector3()).negate(), hit.point),
  };
  p.grass = def.field !== undefined && p.ay > def.field - 0.03 && (mode === 'squeeze' || mode === 'poke');
  pointers.set(e.pointerId, p);
  p.normal = hit.face.normal.clone().transformDirection(S.cur.mesh.matrixWorld);
  p.point = hit.point.clone();
  if (mode === 'roll') {
    p.line = PIN.map(() => ({
      mode: 'roll',
      on: false,
      r: 0.3,
      ir2: 1 / 0.09,
      t: 0,
      dir: p.dir.clone(),
      tx: 0,
      ty: 0,
      tz: 0,
      speed: 0,
    }));
    layPin(e, p);
  }
  if (mode === 'slice') p.cut = { x: p.ax, y: p.ay, z: p.az };
  if (mode === 'pop') {
    S.popHeld = true;
    placeRing(e, S.popPressure);
    showRing();
  }
  if (mode === 'slice') A.slice();
  else if (mode !== 'wax' && mode !== 'tap') A.press(p.force, p.grass);
  holdTool(p, 0, 0);
  if (p.grass && mode === 'squeeze') p.burst = 5;
}

function turn(e, p) {
  const by = (e.clientX - p.x) * TURN;
  const secs = clamp((e.timeStamp - p.time) / 1000, 0.004, 0.1);
  // speed in radians a second, a little smoothed, so a flick coasts the same on every screen
  S.spin += (by / secs - S.spin) * Math.min(1, secs / 0.025);
  S.yaw += by;
  limitYaw(SQ[choice.i]);
  // a toy scanned from life has nothing underneath, so it does not turn over
  const [low, high] = SQ[choice.i].hollow ? [-0.4, 0.95] : OVER;
  S.pitch = clamp(S.pitch + (e.clientY - p.y) * TILT, low, high);
  p.x = e.clientX;
  p.y = e.clientY;
  p.time = e.timeStamp;
}

function pull(e, p) {
  setRay(e);
  const at = new T.Vector3();
  if (!ray.ray.intersectPlane(p.plane, at)) return;
  const by = S.cur.mesh.worldToLocal(at).sub(S.cur.mesh.worldToLocal(p.start.clone()));
  const most = SQ[choice.i].pull || 0.85;
  if (by.length() > most) by.setLength(most);
  p.tx = by.x;
  p.ty = by.y;
  p.tz = by.z;
}

function move(e) {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  e.preventDefault();
  S.idle = 0;
  if (p.rot) return turn(e, p);
  const dx = e.clientX - p.lx;
  const dy = e.clientY - p.ly;
  p.speed += Math.hypot(dx, dy);
  p.lx = e.clientX;
  p.ly = e.clientY;
  if (p.mode === 'pop') return placeRing(e, S.popPressure);
  if (p.mode === 'stretch') return pull(e, p);
  const hit = hitToy(e);
  if (!hit) {
    p.hit = p.mode !== 'wax';
    return;
  }
  const a = anchor(hit);
  const k = p.mode === 'wax' ? 1 : 0.5;
  p.ax += (a.ax - p.ax) * k;
  p.ay += (a.ay - p.ay) * k;
  p.az += (a.az - p.az) * k;
  p.dir.lerp(a.dir, k).normalize();
  p.hit = true;
  p.normal.lerp(hit.face.normal.clone().transformDirection(S.cur.mesh.matrixWorld), 0.25).normalize();
  p.point.copy(hit.point);
  if (p.mode === 'roll') layPin(e, p);
  if (p.mode === 'slice') {
    const to = { x: a.ax, y: a.ay, z: a.az };
    if (Math.hypot(to.x - p.cut.x, to.y - p.cut.y, to.z - p.cut.z) > 0.24) {
      cuts.push({ a: p.cut, b: to, dir: a.dir });
      p.cut = to;
      A.slice();
    }
  }
  holdTool(p, dx, dy);
}

function up(e) {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  pointers.delete(e.pointerId);
  if (!p.sq) return;
  if (p.mode === 'tap' && e.type !== 'pointercancel') {
    // a quick tap lifts long before the spoon has landed: let the knock play out
    if (p.t < TAP) pointers.set(p, p);
    return;
  }
  p.on = false;
  if (p.mode === 'pop') {
    S.popHeld = false;
    hideRing();
    if (S.popPressure > 0.15) A.deflate(S.popPressure);
  } else if (p.mode === 'slice') {
    // the last bit of the cut
    if (Math.hypot(p.ax - p.cut.x, p.ay - p.cut.y, p.az - p.cut.z) > 0.05)
      cuts.push({ a: p.cut, b: { x: p.ax, y: p.ay, z: p.az }, dir: p.dir });
  } else if (p.mode !== 'wax') A.release(p.mode === 'stretch' ? 0.08 : p.depth);
}

export function listen() {
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(type, up);
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  cv.addEventListener('dblclick', (e) => {
    if (hitToy(e)) return;
    S.yaw = SQ[choice.i].yaw;
    S.pitch = SQ[choice.i].pitch;
    S.spin = 0;
  });
}
