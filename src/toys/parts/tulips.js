import * as T from '../../lib/three.js';
import { DSP } from '../../audio/dsp.js';
import { C, clamp, hash, rnd, smooth } from '../../lib/util.js';
import { deco } from '../../render/deco.js';
import { dummy } from '../../render/particles.js';
import { scene } from '../../render/scene.js';
import { butterColor, topSpots } from './toppings.js';

/* the tulip field butter: a patch of grass on top of the butter with a field of tulips in mixed colours.
   Each plant is one mesh (stem, two leaves and a cupped six-petal head) that follows the butter's skin
   and sways when you squeeze. Squeezing also blows a few petals away. */
const TULIP_COLS = [
  // main, tip, base, streak
  ['#ffcf1f', '#fff07a', '#c9d65a', null],
  ['#ff6a1f', '#ffa347', '#f2b33a', null],
  ['#d8172f', '#f0434b', '#f3a03a', null],
  ['#ec5690', '#f8a2c2', '#f3e3a2', null],
  ['#f78fb5', '#fcd0df', '#f4eac0', null],
  ['#fff3f1', '#fde2ea', '#e9efc4', '#f07aa6'],
  ['#fbf7ee', '#ffffff', '#dde8b8', null],
];
function geoBuilder() {
  const P = [],
    Cc = [],
    I = [];
  return {
    grid(nu, nv, pos, col) {
      const o = P.length / 3;
      for (let i = 0; i <= nu; i++)
        for (let j = 0; j <= nv; j++) {
          const t = i / nu,
            s = (j / nv) * 2 - 1,
            p = pos(t, s),
            c = col(t, s);
          P.push(p[0], p[1], p[2]);
          Cc.push(c.r, c.g, c.b);
        }
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          const a = o + i * (nv + 1) + j,
            b = a + nv + 1;
          I.push(a, b, a + 1, b, b + 1, a + 1);
        }
    },
    done() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3));
      g.setIndex(I);
      g.computeVertexNormals();
      return g;
    },
  };
}
function tulipPlant(ci, R) {
  const b = geoBuilder(),
    [m, tp, bs, st] = TULIP_COLS[ci].map((h) => h && C(h)),
    tmp = new T.Color();
  const sh = 0.12 + R() * 0.08,
    bend = (R() - 0.5) * 0.35,
    H = 0.09 + R() * 0.022,
    Rm = 0.037 + R() * 0.007,
    open = R() * R() * 0.5,
    rot = R() * 6.3,
    lift = 0.9 + R() * 0.2;
  const hx = bend * sh;
  // stem
  const s0 = C('#4f8a3c'),
    s1 = C('#6da854');
  b.grid(
    5,
    6,
    (t, s) => {
      const y = t * sh,
        r = 0.0062 * (1 - 0.25 * t);
      return [(bend * y * y) / sh + r * Math.cos(Math.PI * s), y, r * Math.sin(Math.PI * s)];
    },
    (t) => tmp.copy(s0).lerp(s1, t).clone(),
  );
  // two long leaves from the base, sometimes three
  const nl = R() < 0.3 ? 3 : 2,
    l0 = C('#43784a'),
    l1 = C('#6aa36a'),
    lv = C('#8cbf7d');
  for (let k = 0; k < nl; k++) {
    const a = rot + k * 2.4 + R() * 0.6,
      dx = Math.cos(a),
      dz = Math.sin(a),
      L = Math.min(sh * 0.95, 0.1 + R() * 0.08),
      W = 0.02 + R() * 0.008;
    b.grid(
      6,
      4,
      (t, s) => {
        const al = t * L,
          out = al * 0.3 + 0.35 * L * t * t,
          up = al * 0.95 - 0.3 * L * t * t,
          w = W * 2.4 * Math.sqrt(t) * Math.pow(1 - t, 0.85);
        return [dx * out - dz * s * w, up + Math.abs(s) * w * 0.5, dz * out + dx * s * w];
      },
      (t, s) =>
        tmp
          .copy(l0)
          .lerp(l1, t)
          .lerp(lv, (1 - Math.abs(s)) * 0.25)
          .clone(),
    );
  }
  // the head: three outer and three inner cupped petals
  const vary = 0.92 + R() * 0.12;
  for (let k = 0; k < 6; k++) {
    const inner = k >= 3,
      th = rot + (k % 3) * 2.094 + (inner ? 1.047 : 0),
      f = inner ? 0.9 : 1,
      hh = H * (inner ? 0.96 : 1) * lift;
    b.grid(
      8,
      6,
      (t, s) => {
        const hw = 1.12 * Math.pow(1 - Math.pow(t, 2.6), 0.55);
        const rr =
          Rm * (0.42 + 0.58 * Math.sin(Math.PI * (0.1 + 0.72 * t))) * (1 + 0.07 * (1 - s * s)) * f +
          open * Rm * Math.pow(t, 2.5) * 0.7;
        const a = th + s * hw,
          y = t * hh - hh * 0.08 * s * s * t * t;
        return [hx + rr * Math.cos(a), sh - 0.004 + y, rr * Math.sin(a)];
      },
      (t, s) => {
        tmp
          .copy(bs)
          .lerp(m, smooth(0, 0.28, t))
          .lerp(tp, Math.pow(t, 2) * 0.65);
        if (st) {
          const fl = Math.pow(Math.max(0, Math.sin(s * 9 + k * 1.7)), 6) * smooth(0.25, 1, t);
          tmp.lerp(st, fl * 0.75);
        }
        tmp.lerp(tp, Math.pow(Math.abs(s), 6) * 0.35);
        return tmp.clone().multiplyScalar(vary * (inner ? 0.93 : 1));
      },
    );
  }
  // the cup's floor, so an open flower seen from above is closed underneath, with a pale green-gold heart
  const hb = bs.clone().multiplyScalar(0.8),
    hc = C('#d9cf6a');
  b.grid(
    3,
    10,
    (t, s) => {
      const rr = t * Rm * 0.47;
      return [hx + rr * Math.cos(Math.PI * s), sh - 0.004 - 0.008 * (1 - t), rr * Math.sin(Math.PI * s)];
    },
    (t) => tmp.copy(hc).lerp(hb, t).clone(),
  );
  const g = b.done();
  g.userData.head = [hx, sh + H * 0.55, 0];
  return g;
}
function grassTuft(R) {
  const b = geoBuilder(),
    g0 = C('#2c6a20'),
    g1 = C('#5aa834'),
    tmp = new T.Color();
  for (let k = 0; k < 9; k++) {
    const a = R() * 6.3,
      r = R() * 0.04,
      bx = Math.cos(a) * r,
      bz = Math.sin(a) * r,
      h = 0.04 + R() * 0.045,
      la = R() * 6.3,
      lx = Math.cos(la) * 0.4,
      lz = Math.sin(la) * 0.4,
      px = -lz,
      pz = lx,
      w0 = 0.004 + R() * 0.002,
      tip = g1.clone().lerp(C('#8cc94e'), R() * 0.4);
    b.grid(
      3,
      1,
      (t, s) => {
        const w = w0 * (1 - t);
        return [bx + lx * t * t * h + px * s * w, t * h, bz + lz * t * t * h + pz * s * w];
      },
      (t) => tmp.copy(g0).lerp(tip, t).clone(),
    );
  }
  return b.done();
}
let FIELD_MAT = null;
function tulipField(sq) {
  if (!FIELD_MAT)
    FIELD_MAT = new T.MeshPhysicalMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.5,
      clearcoat: 0.18,
      clearcoatRoughness: 0.6,
    });
  const R = DSP.rng(2024),
    add = (geo, vi, o) => {
      deco(sq, geo, null, null, { vi, orient: true, off: -0.004, spin: R() * 6.3, mat: FIELD_MAT, s: [o.k, o.k, o.k] });
      Object.assign(sq.decor[sq.decor.length - 1], o);
    };
  // grass first so the flowers stand among it
  const tufts = [];
  for (let k = 0; k < 6; k++) tufts.push(grassTuft(R));
  for (const vi of topSpots(sq, 140, 0.78, 0.53))
    add(tufts[Math.floor(R() * 6)], vi, { k: 0.9 + R() * 0.4, sway: 0.6, ph: R() * 6.3 });
  // colour bands across the field, like rows in a bulb farm, with a few strays
  const BANDS = [0, 1, 2, 4, 5, 3, 6, 4, 0, 2, 5, 1, 3, 6];
  for (const vi of topSpots(sq, 78, 0.74, 0.5)) {
    const x = sq.rest[vi * 3],
      z = sq.rest[vi * 3 + 2];
    let ci = BANDS[clamp(Math.floor((x * 0.8 - z * 0.6 + 1.05) / 0.16), 0, BANDS.length - 1)];
    if (R() < 0.15) ci = Math.floor(R() * 7);
    const g = tulipPlant(ci, R);
    add(g, vi, { k: 0.95 + R() * 0.15, sway: 1, ph: R() * 6.3, head: g.userData.head, pcol: C(TULIP_COLS[ci][0]) });
  }
}
const fieldColor = (p, n) => {
  if (n.y > 0.5 + 0.12 * hash(p.x * 13, p.y * 13, p.z * 13)) {
    const h = hash(p.x * 31, p.y * 31, p.z * 31);
    return h < 0.33 ? '#3a8429' : h < 0.66 ? '#4a9632' : '#5ba73c';
  }
  return butterColor(p, n);
};
// petals that blow away in the wind
const PET = [],
  PETMAX = 72;
let petMesh = null,
  petT = 0;
function petals() {
  if (petMesh) return petMesh;
  const g = new T.CircleGeometry(1, 12),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i);
    p.setXYZ(i, x * 0.03, y * 0.045, x * x * 0.014 + (y > 0 ? y * y * 0.006 : 0));
  }
  g.computeVertexNormals();
  petMesh = new T.InstancedMesh(g, new T.MeshPhysicalMaterial({ side: T.DoubleSide, roughness: 0.5, clearcoat: 0.2 }), PETMAX);
  petMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  petMesh.frustumCulled = false;
  const z = new T.Matrix4().makeScale(0, 0, 0),
    w = new T.Color(1, 1, 1);
  for (let i = 0; i < PETMAX; i++) {
    PET.push({ life: 0, p: new T.Vector3(), v: new T.Vector3(), r: new T.Euler(), av: new T.Vector3() });
    petMesh.setMatrixAt(i, z);
    petMesh.setColorAt(i, w);
  }
  scene.add(petMesh);
  return petMesh;
}
function emitPetal(pos, col) {
  petals();
  const i = PET.findIndex((q) => q.life <= 0);
  if (i < 0) return;
  const q = PET[i];
  q.p.copy(pos);
  q.v.set(rnd(0.15, 0.45), rnd(0.3, 0.65), rnd(-0.25, 0.25));
  q.life = rnd(2.8, 4);
  q.age = 0;
  q.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
  q.av.set(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6));
  petMesh.setColorAt(i, col.clone().multiplyScalar(rnd(0.9, 1.05)));
  petMesh.instanceColor.needsUpdate = true;
}
function updPetals(dt) {
  if (!petMesh) return;
  petT += dt;
  let any = false;
  for (let i = 0; i < PETMAX; i++) {
    const q = PET[i];
    if (q.life <= 0) continue;
    any = true;
    q.life -= dt;
    q.age += dt;
    const wind = 0.5 + 0.3 * Math.sin(petT * 0.9 + i * 0.3);
    q.v.x += (wind - q.v.x) * 1.1 * dt;
    q.v.z += (Math.sin(petT * 1.3 + i) * 0.18 - q.v.z) * dt;
    q.v.y = Math.max(q.v.y - 1.3 * dt, -0.26) + Math.sin(petT * 6 + i) * 0.015;
    q.p.addScaledVector(q.v, dt);
    if (q.p.y < -0.84) {
      q.p.y = -0.84;
      q.v.set(0, 0, 0);
      q.av.set(0, 0, 0);
      q.life = Math.min(q.life, 0.6);
    }
    q.r.x += q.av.x * dt;
    q.r.y += q.av.y * dt;
    q.r.z += q.av.z * dt;
    const k = q.life <= 0 ? 0 : Math.min(1, q.life / 0.6, q.age / 0.12);
    dummy.position.copy(q.p);
    dummy.rotation.copy(q.r);
    dummy.scale.setScalar(k);
    dummy.updateMatrix();
    petMesh.setMatrixAt(i, dummy.matrix);
  }
  if (any || petMesh.userData.live) petMesh.instanceMatrix.needsUpdate = true;
  petMesh.userData.live = any;
}

export { fieldColor, tulipField, emitPetal, updPetals };
