// The thin shell a coat of wax makes, modelled on real squishies with four or five coats of wax.
// It starts as one whole, stiff skin. When a press bends a piece more than wax can bend, that piece snaps in two along a
// long curved cut: around the finger or straight out from it. A cut only runs through the piece it broke, so new cracks
// stop at older ones, as they do in real wax. Every broken piece becomes a sheet of its own (see wax-sheet.js): a stiff
// plate that rides on the soft toy under it, tips into the dent, slides over its neighbours and shades what is below.
// The more a sheet is worked the looser it gets, until it hangs off and drops.
import * as T from '../lib/three.js';
import { clamp, rnd, smooth } from '../lib/util.js';
import { islands } from '../shapes/islands.js';
import { crumb, shell } from '../render/particles.js';
import { PIECES } from '../render/wax-glsl.js';
import { sheetMat } from '../render/wax-sheet.js';
import { KINDS, MOST_LAYERS } from '../toys/waxes.js';

const ROWS = 6; // of the table the shader reads: four about each cut, two about each piece
const THIN = 0.04; // less wax than this does not count
const RACE = 4.5; // how fast a crack runs over the toy
const GLIDE = 0.45; // how much of the toy's sideways movement a plate follows
const DEEPEST = 15; // cuts within cuts; the shader follows no more than 16
const BIGGEST = 6000; // triangles; a larger piece stays part of the toy's own mesh until it breaks smaller

const tri = (x) => Math.abs(x - Math.floor(x) - 0.5) - 0.25;
// takes the ruler-straightness out of the cuts; the same as wxWarp in the shader
function warp(x, y, z, o) {
  o[0] = x + 0.05 * tri(y * 1.9 + 0.1) + 0.006 * tri(y * 17 + 0.6);
  o[1] = y + 0.05 * tri(z * 1.9 + 0.7) + 0.006 * tri(z * 17 + 0.1);
  o[2] = z + 0.05 * tri(x * 1.9 + 0.4) + 0.006 * tri(x * 17 + 0.5);
  return o;
}
const W = [0, 0, 0];
const V = new T.Vector3();
const U = new T.Vector3();
const SQUASH = new T.Matrix4();
const SETTLED = { D: [0, 0, 0], w: [0, 0, 0] };

class WaxShell {
  /** @param {import('./squishy.js').Squishy} sq */
  constructor(sq) {
    this.sq = sq;
    const { N, rest } = sq;
    this.data = new Float32Array(PIECES * ROWS * 4);
    this.table = new T.DataTexture(this.data, PIECES, ROWS, T.RGBAFormat, T.FloatType);
    this.uniforms = {
      uShards: { value: this.table },
      uAny: { value: 0 },
      uCoat: { value: new T.Vector4() }, // roughness, gloss, milkiness, how white it breaks
      uCoat2: { value: new T.Vector4() }, // sandy grain, metal, glitter
    };
    this.layers = []; // one colour for each coat on it, the innermost first
    this.setKind({ k: 'wax' });
    this.warped = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      warp(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2], W);
      this.warped.set(W, i * 3);
    }
    this.piece = new Uint8Array(N); // which piece each point is in
    this.edge = new Float32Array(N); // how far it is from the nearest crack
    this.all = Array.from({ length: N }, (_, i) => i);
    this.allTris = Array.from({ length: sq.g.index.count / 3 }, (_, t) => t * 3);
    this.points = new Uint32Array(PIECES); // points with wax on them
    this.gone = new Uint8Array(PIECES);
    this.size = new Float32Array(PIECES);
    this.lift = new Float32Array(PIECES); // 0 stuck to the toy, 1 only just hanging on
    this.grip = new Float32Array(PIECES); // how loose it has to get before it drops
    this.salt = new Float32Array(PIECES);
    this.stiff = new Float32Array(PIECES);
    this.sheets = new Array(PIECES).fill(null);
    this.inert = new Float32Array(PIECES * 6); // how it resists turning, upside down
    this.lean = new Float32Array(PIECES * 3); // how crooked it sits
    this.mid = new Float32Array(PIECES * 6); // middle and facing
    this.strain = new Float32Array(PIECES);
    this.st = new Float32Array(PIECES * 5);
    this.reach = new Float32Array(PIECES); // how far each crack may run
    // how coarse the toy's mesh is: a crack's bend is spread over a couple of triangles, or the outline turns to teeth
    const ix = sq.g.index.array;
    let long = 0;
    const some = Math.min(600, ix.length / 3);
    for (let k = 0; k < some; k++) {
      const t = Math.floor((k / some) * (ix.length / 3)) * 3;
      const a = ix[t] * 3;
      const b = ix[t + 1] * 3;
      long += Math.hypot(rest[a] - rest[b], rest[a + 1] - rest[b + 1], rest[a + 2] - rest[b + 2]) / some;
    }
    this.soft = clamp(long * 1.6, 0.04, 0.1);
    this.clock = 0;
    this.press = 0;
    this.wasPressed = false;
    this.clear();
  }

  // whole again, with no cracks
  clear() {
    const { data } = this;
    for (let q = 0; q < PIECES; q++) this.undress(q);
    data.fill(0);
    data[3 * PIECES * 4] = data[3 * PIECES * 4 + 1] = -1;
    this.cuts = 0;
    this.pieces = 1;
    this.piece.fill(0);
    this.edge.fill(9);
    this.gone.fill(0);
    this.lift.fill(0);
    this.strain.fill(0);
    this.own = [this.all];
    this.tris = [this.allTris];
    this.path = [[]]; // the cuts around each piece, and which side of each it is on
    this.slot = [-1]; // where the shader's tree points at this piece
    this.size[0] = 9;
    this.stiff[0] = 0.85;
    this.nextSplit = this.lastFall = 0;
    this.left = 0;
    this.easy = 1;
    this.peeling = null;
    this.press = 0;
    this.sent();
  }
  // what the coat is made of, from a colour on the tray
  setKind(w) {
    this.kind = KINDS[w.k];
    const c = this.kind;
    this.uniforms.uCoat.value.set(c.rough, c.gloss, c.milk, c.frost);
    this.uniforms.uCoat2.value.set(c.grain || 0, w.metal || 0, w.glitter || 0, c.pores || 0);
    this.sq.wearHull(!!w.hull);
  }
  addLayer(colour) {
    if (this.layers.length < MOST_LAYERS) this.layers = [...this.layers, colour.clone()];
    else this.layers = [...this.layers.slice(1), colour.clone()];
  }
  get deep() {
    return Math.max(1, this.layers.length);
  }
  // how thick the coat is, and how much harder it is to break than four coats of wax
  get thick() {
    return 0.007 + 0.0042 * this.deep;
  }
  get hard() {
    return this.kind.tough * (0.55 + 0.11 * this.deep);
  }
  sent() {
    this.uniforms.uAny.value = 1;
    this.table.needsUpdate = true;
  }
  // new wax where a piece had fallen off
  heal(q) {
    if (!this.gone[q]) return;
    this.gone[q] = 0;
    this.lift[q] = 0;
    this.data[(5 * PIECES + q) * 4] = 0;
    this.table.needsUpdate = true;
  }

  // How far point i is outside a cut; below 0 is inside. A cut is a big ball, but it only goes so deep behind the finger.
  outside(c, i) {
    const j = i * 3;
    const w = this.warped;
    return Math.max(
      Math.hypot(w[j] - c[0], w[j + 1] - c[1], w[j + 2] - c[2]) - c[3],
      c[7] - (w[j] * c[4] + w[j + 1] * c[5] + w[j + 2] * c[6]),
    );
  }

  // snap piece q in two
  split(q, c, from, reach) {
    if (this.pieces >= PIECES || this.path[q].length >= DEEPEST) return -1;
    const { sq, data, piece, edge } = this;
    const mine = [];
    const theirs = [];
    let a = 0;
    let b = 0;
    for (const i of this.own[q]) {
      const waxed = sq.wax[i] >= THIN;
      if (this.outside(c, i) < 0) {
        mine.push(i);
        if (waxed) a++;
      } else {
        theirs.push(i);
        if (waxed) b++;
      }
    }
    if (a < 6 || b < 6) return -1;
    const r = this.pieces++;
    const k = this.cuts++;
    for (const i of theirs) piece[i] = r;
    for (const i of this.own[q]) edge[i] = Math.min(edge[i], Math.abs(this.outside(c, i)));
    this.own[q] = mine;
    this.own[r] = theirs;
    const ix = sq.g.index.array;
    const [tq, tr] = [[], []];
    for (const t of this.tris[q]) {
      const [x, y, z] = [piece[ix[t]], piece[ix[t + 1]], piece[ix[t + 2]]];
      if (x === q || y === q || z === q) tq.push(t);
      if (x === r || y === r || z === r) tr.push(t);
    }
    this.tris[q] = tq;
    this.tris[r] = tr;
    this.path[r] = [...this.path[q], [c, 1, k]];
    this.path[q] = [...this.path[q], [c, -1, k]];
    data.set(c, k * 4);
    data.set(c.slice(4), (PIECES + k) * 4);
    data.set([from[0], from[1], from[2], 0.03], (2 * PIECES + k) * 4);
    this.reach[k] = reach;
    // hang the two halves on the tree where the whole piece was
    if (this.slot[q] >= 0) data[this.slot[q]] = k;
    const kids = (3 * PIECES + k) * 4;
    data[kids] = -1 - q;
    data[kids + 1] = -1 - r;
    this.slot[q] = kids;
    this.slot[r] = kids + 1;
    this.lift[r] = this.lift[q] = this.lift[q] * 0.8;
    this.measure(q);
    this.measure(r);
    this.points[q] = a;
    this.points[r] = b;
    this.dress(q);
    this.dress(r);
    this.sent();
    return r;
  }

  measure(q) {
    const { mid, sq, inert } = this;
    const { rest, wax } = sq;
    const n0 = sq.coatN;
    const own = this.own[q];
    const m = q * 6;
    mid.fill(0, m, m + 6);
    let n = 0;
    for (const i of own) {
      if (wax[i] < THIN) continue;
      n++;
      for (let k = 0; k < 3; k++) {
        mid[m + k] += rest[i * 3 + k];
        mid[m + 3 + k] += n0[i * 3 + k];
      }
    }
    n ||= 1;
    for (let k = 0; k < 3; k++) mid[m + k] /= n;
    const l = Math.hypot(mid[m + 3], mid[m + 4], mid[m + 5]) || 1;
    for (let k = 3; k < 6; k++) mid[m + k] /= l;
    let [xx, yy, zz, xy, xz, yz] = [0, 0, 0, 0, 0, 0];
    for (const i of own) {
      if (wax[i] < THIN) continue;
      const x = rest[i * 3] - mid[m];
      const y = rest[i * 3 + 1] - mid[m + 1];
      const z = rest[i * 3 + 2] - mid[m + 2];
      xx += x * x;
      yy += y * y;
      zz += z * z;
      xy += x * y;
      xz += x * z;
      yz += y * z;
    }
    this.size[q] = Math.sqrt((xx + yy + zz) / n) * 1.4;
    const e = (xx + yy + zz) * 0.01 + 1e-6;
    const [a, b, c, d, f, g] = [yy + zz + e, xx + zz + e, xx + yy + e, -xy, -xz, -yz];
    const det = a * (b * c - g * g) - d * (d * c - g * f) + f * (d * g - b * f) || 1;
    inert.set(
      [b * c - g * g, a * c - f * f, a * b - d * d, f * g - d * c, d * g - f * b, d * f - a * g].map((v) => v / det),
      m,
    );
    this.stiff[q] = this.cuts ? 1 : 0.85;
    this.grip[q] = rnd(0.6, 2.2) * this.kind.grip;
    this.salt[q] = Math.random();
    const up = new T.Vector3(mid[m + 3], mid[m + 4], mid[m + 5]);
    const lean = new T.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).cross(up).normalize();
    lean.multiplyScalar(rnd(0.04, 0.13)).toArray(this.lean, q * 3);
  }

  // make a broken piece into a sheet of its own; the toy's mesh then shows the bare squishy there
  dress(q) {
    this.undress(q);
    if (this.gone[q] || this.points[q] < 4 || this.tris[q].length > BIGGEST) return;
    const m = this.chunk(q);
    if (!m) return;
    m.matrixAutoUpdate = false;
    m.renderOrder = 5;
    this.sheets[q] = m;
    this.sq.group.add(m);
    this.data[(5 * PIECES + q) * 4] = 1;
    this.sq.waxDirty = true;
    this.place(q);
  }
  undress(q) {
    const m = this.sheets[q];
    if (!m) return;
    this.sq.group.remove(m);
    m.geometry.dispose();
    m.material.dispose();
    this.sheets[q] = null;
    this.data[(5 * PIECES + q) * 4] = this.gone[q];
  }

  // called once a frame
  frame(dt, fingers, events) {
    this.clock += dt;
    if (this.peeling) this.ripple(3);
    const { data } = this;
    let changed = false;
    // cracks that are still running
    for (let k = 0; k < this.cuts; k++) {
      const w = (2 * PIECES + k) * 4 + 3;
      if (data[w] < this.reach[k]) {
        data[w] = Math.min(this.reach[k], data[w] + dt * RACE);
        changed = true;
      }
    }
    const pressing = fingers.length > 0;
    if (pressing) {
      // sliding a finger along is as good as pressing again
      for (const f of fingers) {
        if (f.wax && Math.hypot(f.ax - f.wax[0], f.ay - f.wax[1], f.az - f.wax[2]) < 0.2) continue;
        f.wax = [f.ax, f.ay, f.az];
        this.press++;
        if (!this.cuts) this.measure(0);
        this.left = Math.max(2, Math.round((this.cuts ? 6 : 8) * this.kind.burst * (1.32 - 0.065 * this.deep)));
        this.falls = 0;
        // old cracks here run on
        for (let k = 0; k < this.cuts; k++) {
          const o = (2 * PIECES + k) * 4;
          if (Math.hypot(data[o] - f.ax, data[o + 1] - f.ay, data[o + 2] - f.az) < f.r) this.reach[k] += f.r * 0.5;
        }
      }
      this.bend(fingers);
      const b = this.brittle(fingers);
      for (let q = 0; q < this.pieces; q++) this.strain[q] *= b;
      this.easy = b;
      // glue is a skin: it bends with the squishy, and only tears when it is pulled
      const tears = !this.kind.film || fingers.some((f) => f.mode === 'stretch');
      if (tears && this.left > 0 && this.clock > this.nextSplit) this.snap(fingers, events);
      // a small dent works less wax at once, so it works it harder
      this.loosen(dt * (clamp(0.52 / fingers[0].r, 1, 1.6) / (0.72 + 0.07 * this.deep)), events);
    }
    this.wasPressed = pressing;
    if (changed) this.sent();
  }

  // how much each piece is being bent: how unevenly the toy under it has tilted
  bend(fingers) {
    const { sq, st, piece, strain } = this;
    const { N, rest, rn, wax } = sq;
    const nor = sq.g.attributes.normal.array;
    const n0 = sq.coatN;
    st.fill(0);
    const step = Math.max(1, Math.floor(N / 9000));
    for (const f of fingers) {
      const far = (f.r * 1.15) ** 2;
      for (let i = this.press % step; i < N; i += step) {
        const j = i * 3;
        if ((rest[j] - f.ax) ** 2 + (rest[j + 1] - f.ay) ** 2 + (rest[j + 2] - f.az) ** 2 > far || wax[i] < THIN) continue;
        if (rn[j] * f.dir.x + rn[j + 1] * f.dir.y + rn[j + 2] * f.dir.z > 0.2) continue;
        const s = piece[i] * 5;
        const x = nor[j] - n0[j];
        const y = nor[j + 1] - n0[j + 1];
        const z = nor[j + 2] - n0[j + 2];
        st[s] += x;
        st[s + 1] += y;
        st[s + 2] += z;
        st[s + 3] += x * x + y * y + z * z;
        st[s + 4]++;
      }
    }
    for (let q = 0; q < this.pieces; q++) {
      const s = q * 5;
      const n = st[s + 4];
      strain[q] = n < 4 ? 0 : Math.sqrt(Math.max(0, st[s + 3] / n - (st[s] ** 2 + st[s + 1] ** 2 + st[s + 2] ** 2) / (n * n)));
    }
  }

  // Some toys only dent a little. Their wax is taken to be that much more brittle, so every toy cracks as readily.
  brittle(fingers) {
    let deep = 0;
    for (const f of fingers) deep = Math.max(deep, (f.mode === 'stretch' ? 0.3 : this.sq.def.depth) / f.r);
    return clamp(0.68 / (deep || 0.68), 1, 2.6);
  }

  // the piece bent worst breaks
  snap(fingers, events) {
    const { strain, size, points, gone } = this;
    let worst = -1;
    let most = 0;
    for (let q = 0; q < this.pieces; q++) {
      if (gone[q] || points[q] < 16 || size[q] < this.kind.small * (0.75 + 0.06 * this.deep)) continue;
      const over = strain[q] / ((0.1 + 0.012 / size[q]) * this.hard * (this.cuts ? 1 : 1.35));
      if (over > 1 && over * Math.min(1, size[q] * 2) > most) {
        most = over * Math.min(1, size[q] * 2);
        worst = q;
      }
    }
    // pulled long or squashed flat as a whole, it breaks across
    const whole = Math.abs(this.sq.sq) > 0.1;
    if (worst < 0 && whole) {
      for (let q = 0; q < this.pieces; q++)
        if (!gone[q] && points[q] > 40 && size[q] > 0.4 && (worst < 0 || size[q] > size[worst])) worst = q;
    }
    if (worst < 0) return;
    const m = worst * 6;
    const near = (f) => (this.mid[m] - f.ax) ** 2 + (this.mid[m + 1] - f.ay) ** 2 + (this.mid[m + 2] - f.az) ** 2;
    const f = fingers.reduce((a, b) => (near(b) < near(a) ? b : a));
    const first = !this.cuts;
    if (!this.breakUp(worst, f)) {
      this.nextSplit = this.clock + 0.05;
      return;
    }
    this.left--;
    // a burst of snaps, then one now and then
    this.nextSplit = this.clock + (this.left % 3 ? rnd(0.02, 0.06) : rnd(0.12, 0.3));
    events.push(['crack', first ? 30 : 6 + size[worst] * 30]);
  }

  // Find the cut that breaks piece q most naturally: try a handful and keep the one that leaves two compact halves.
  breakUp(q, f, wide = 1.3) {
    const { sq, warped } = this;
    const r = f.r;
    const some = [];
    const own = this.own[q];
    for (let tries = 0; tries < 700 && some.length < 130; tries++) {
      const i = own[Math.floor(Math.random() * own.length)];
      const j = i * 3;
      if (sq.wax[i] < THIN) continue;
      if (Math.hypot(sq.rest[j] - f.ax, sq.rest[j + 1] - f.ay, sq.rest[j + 2] - f.az) < r * wide) some.push(i);
    }
    if (some.length < 10) return false;
    warp(f.ax, f.ay, f.az, W);
    const F = new T.Vector3(W[0], W[1], W[2]);
    const n = new T.Vector3(-f.dir.x, -f.dir.y, -f.dir.z);
    const across = () => new T.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).cross(n).normalize();
    const curve = () => rnd(0.7, 3) * (Math.random() < 0.5 ? -1 : 1);
    const deep = () => F.dot(n) - r * rnd(0.5, 0.95); // no deeper into the toy than this
    // a gently curved cut through a point, with m across it
    const line = (at, m) => {
      const R = curve();
      const c = at.clone().addScaledVector(m, R);
      // seen from inside the ball or outside, the cut is the same line
      return [c.x, c.y, c.z, Math.abs(R), n.x, n.y, n.z, deep()];
    };
    let best = null;
    let most = 0;
    for (let k = 0; k < 14; k++) {
      const s = some[Math.floor(Math.random() * some.length)] * 3;
      const at = new T.Vector3(warped[s], warped[s + 1], warped[s + 2]);
      let c;
      let like = 1;
      const kind = k % 6;
      if (kind < 3) {
        // around the finger
        const o = F.clone().addScaledVector(across(), r * rnd(0.05, 0.45));
        c = [o.x, o.y, o.z, r * rnd(0.42, 1.15), n.x, n.y, n.z, deep()];
        like = 1.15;
      } else if (kind < 5) {
        c = line(F.clone().addScaledVector(across(), rnd(0, 0.08)), across());
      } else {
        // out from the finger, through this piece
        const m = at.clone().sub(F).cross(n).normalize();
        if (m.lengthSq() < 0.5) continue;
        c = line(at, m);
      }
      const g = this.gain(some, c) * like * rnd(0.75, 1.25);
      if (g > most) {
        most = g;
        best = c;
      }
    }
    if (!best || most < 0.12) return false;
    // it starts where the cut passes closest to the finger
    let from = some[0];
    let close = 1e9;
    for (const i of some) {
      const j = i * 3;
      const d =
        Math.abs(this.outside(best, i)) * 3 + Math.hypot(sq.rest[j] - f.ax, sq.rest[j + 1] - f.ay, sq.rest[j + 2] - f.az) * 0.5;
      if (d < close) {
        close = d;
        from = i;
      }
    }
    const j = from * 3;
    if (this.split(q, best, [sq.rest[j], sq.rest[j + 1], sq.rest[j + 2]], r * rnd(0.9, 1.7)) < 0) return false;
    let crumbs = Math.random() < 0.6 ? 2 : 1;
    for (const i of some) {
      if (this.edge[i] > 0.03 || !crumbs) continue;
      this.crumbAt(i, 0.6);
      crumbs--;
    }
    return true;
  }

  // a knock from the spoon: the coat stars right there, whatever the toy does under it
  strike(f, events) {
    if (!(this.sq.waxAvg > 0.01)) return;
    if (!this.cuts) this.measure(0);
    const n = Math.max(2, Math.round((this.kind.film ? 0 : 5) * this.kind.burst * (1.3 - 0.06 * this.deep)));
    let made = 0;
    for (let k = 0; k < n; k++) {
      const q = this.under(f);
      if (q < 0 || this.gone[q] || this.size[q] < this.kind.small) break;
      if (this.kind.film || !this.breakUp(q, f)) break;
      made++;
      this.lift[q] = Math.min(3, this.lift[q] + 0.35);
    }
    const q = this.under(f);
    if (q >= 0 && !this.gone[q] && this.size[q] < 0.5 && this.lift[q] > this.grip[q] * 0.7) {
      this.breakOff(q, 0.8, true);
      events.push(['fall', q]);
    }
    if (made) events.push(['crack', 30]);
  }
  // which piece is at this spot
  under(f) {
    const { rest, wax } = this.sq;
    let best = -1;
    let near = 1e9;
    for (let i = 0; i < this.sq.N; i++) {
      if (wax[i] < THIN) continue;
      const d = (rest[i * 3] - f.ax) ** 2 + (rest[i * 3 + 1] - f.ay) ** 2 + (rest[i * 3 + 2] - f.az) ** 2;
      if (d < near) {
        near = d;
        best = this.piece[i];
      }
    }
    return near < 0.02 ? best : -1;
  }
  // The knife: a clean straight cut from a to b (spots on the toy at rest), going in along dir. Cuts every piece it crosses.
  slice(a, b, dir, events) {
    const { sq, warped } = this;
    if (!(sq.waxAvg > 0.01)) return;
    if (!this.cuts) this.measure(0);
    warp(a.x, a.y, a.z, W);
    const A = new T.Vector3(W[0], W[1], W[2]);
    warp(b.x, b.y, b.z, W);
    const B = new T.Vector3(W[0], W[1], W[2]);
    const along = B.clone().sub(A);
    const long = along.length();
    if (long < 0.02) return;
    along.divideScalar(long);
    const n = new T.Vector3(-dir.x, -dir.y, -dir.z);
    const m = along.clone().cross(n).normalize();
    const c = A.clone().addScaledVector(m, 9);
    const cut = [c.x, c.y, c.z, 9, n.x, n.y, n.z, Math.min(A.dot(n), B.dot(n)) - 0.3];
    const both = new Map();
    const v = new T.Vector3();
    for (let i = 0; i < sq.N; i++) {
      if (sq.wax[i] < THIN) continue;
      v.set(warped[i * 3], warped[i * 3 + 1], warped[i * 3 + 2]).sub(A);
      const t = v.dot(along);
      if (t < -0.05 || t > long + 0.05 || Math.abs(v.dot(n)) > 0.3 || Math.abs(v.dot(m)) > 0.12) continue;
      const q = this.piece[i];
      const s = both.get(q) || [0, 0];
      s[v.dot(m) > 0 ? 0 : 1]++;
      both.set(q, s);
    }
    let made = 0;
    for (const [q, [x, y]] of both) {
      if (this.gone[q] || x < 2 || y < 2) continue;
      const r = this.split(q, cut, [a.x, a.y, a.z], 9);
      if (r < 0) continue;
      made++;
      if (this.kind.film)
        for (const k of [q, r]) if (this.size[k] < 0.7) this.lift[k] = Math.max(this.lift[k], this.grip[k] * 0.8);
    }
    if (made) events.push(['crack', 10]);
  }

  // how much more compact the two halves are than the whole, from 0 to 1
  gain(some, c) {
    const { warped } = this;
    const s = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const i of some) {
      const o = this.outside(c, i) < 0 ? 0 : 5;
      const [x, y, z] = [warped[i * 3], warped[i * 3 + 1], warped[i * 3 + 2]];
      s[o]++;
      s[o + 1] += x;
      s[o + 2] += y;
      s[o + 3] += z;
      s[o + 4] += x * x + y * y + z * z;
    }
    const few = Math.min(s[0], s[5]);
    if (few < some.length * 0.12) return 0;
    const spread = (n, x, y, z, w) => w - (x * x + y * y + z * z) / n;
    const whole = spread(s[0] + s[5], s[1] + s[6], s[2] + s[7], s[3] + s[8], s[4] + s[9]);
    return 1 - (spread(s[0], s[1], s[2], s[3], s[4]) + spread(s[5], s[6], s[7], s[8], s[9])) / (whole || 1);
  }

  // worked wax lets go of the toy, and in the end drops off
  loosen(dt, events) {
    const { lift, strain, size, gone, points, st } = this;
    let drop = -1;
    for (let q = 0; q < this.pieces; q++) {
      const n = st[q * 5 + 4];
      if (gone[q] || n < 3 || size[q] > 0.62 || points[q] < 5) continue;
      const tip = Math.hypot(st[q * 5], st[q * 5 + 1], st[q * 5 + 2]) / n;
      // once it starts to let go, the cracks around it run all the way
      if (lift[q] < 0.08) for (const [, , k] of this.path[q]) this.reach[k] = 9;
      lift[q] = Math.min(3, lift[q] + dt * (strain[q] * 0.8 + tip * 0.5 * this.easy));
      if (lift[q] > this.grip[q] && (drop < 0 || lift[q] - this.grip[q] > lift[drop] - this.grip[drop])) drop = q;
    }
    if (drop < 0 || this.falls >= 2 || this.clock - this.lastFall < 0.28) return;
    this.falls++;
    this.lastFall = this.clock;
    this.breakOff(drop, 0.6, true);
    events.push(['fall', drop]);
  }

  crumbAt(i, boost, size = 1) {
    const { sq } = this;
    const p = sq.g.attributes.position.array;
    const n = sq.g.attributes.normal.array;
    const at = sq.mesh.localToWorld(new T.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]));
    const out = new T.Vector3(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]).transformDirection(sq.mesh.matrixWorld);
    at.addScaledVector(out, 0.01);
    out.multiplyScalar(rnd(0.25, 0.9) * boost).add(new T.Vector3(rnd(-0.3, 0.3), rnd(0.1, 0.8) * boost, rnd(-0.3, 0.3)));
    const c = new T.Color(sq.wc[i * 3], sq.wc[i * 3 + 1], sq.wc[i * 3 + 2]).lerp(new T.Color(0.9, 0.9, 0.9), rnd(0.35, 0.6));
    crumb(at, out, c, size * rnd(0.007, 0.02) * (Math.random() < 0.15 ? 1.8 : 1));
  }

  // Wax is stiff: each piece moves as one plate, in the way that best follows the dent under it.
  stiffen() {
    const { sq, data, gone, stiff, mid, lift, salt } = this;
    if (!(sq.waxAvg > 0.01)) return;
    const { rest, rn, wax } = sq;
    const pos = sq.g.attributes.position.array;
    const A = sq.axis;
    const s = sq.sq;
    const hold = 1 - Math.min(1, sq.inflate * 5); // blown up, the coat swells with the toy until it bursts
    for (let q = 0; q < this.pieces; q++) {
      if (gone[q]) continue;
      if (this.sheets[q]) {
        this.place(q);
        continue;
      }
      const { D, w } = this.settle(q);
      const tip = Math.hypot(w[0], w[1], w[2]);
      const loose = Math.min(1, lift[q]);
      const up = this.cuts ? 0.013 * salt[q] + 0.026 * (0.1 + 0.9 * salt[q]) * Math.min(1, loose * 0.7 + tip * 1.7) : 0;
      const m = q * 6;
      const row = (4 * PIECES + q) * 4;
      // how its facing has turned
      data[row] = w[1] * mid[m + 5] - w[2] * mid[m + 4];
      data[row + 1] = w[2] * mid[m + 3] - w[0] * mid[m + 5];
      data[row + 2] = w[0] * mid[m + 4] - w[1] * mid[m + 3];
      data[row + 3] = up;
      data[row + PIECES * 4 + 1] = loose * 0.75;
      data[row + PIECES * 4 + 2] = stiff[q] * hold;
      for (const i of this.own[q]) {
        if (wax[i] < THIN) continue;
        const k = stiff[q] * hold * smooth(0, this.soft, this.edge[i]);
        if (k <= 0) continue;
        const j = i * 3;
        const rx = rest[j] - mid[m];
        const ry = rest[j + 1] - mid[m + 1];
        const rz = rest[j + 2] - mid[m + 2];
        let x = rest[j] + D[0] + w[1] * rz - w[2] * ry + rn[j] * up;
        let y = rest[j + 1] + D[1] + w[2] * rx - w[0] * rz + rn[j + 1] * up;
        let z = rest[j + 2] + D[2] + w[0] * ry - w[1] * rx + rn[j + 2] * up;
        // the squash of the whole toy, as in Squishy.step
        const a = (x * A.x + y * A.y + z * A.z) * s * 1.5;
        x += x * s * 0.5 - A.x * a;
        y += y * s * 0.5 - A.y * a;
        z += z * s * 0.5 - A.z * a;
        pos[j] += (x - pos[j]) * k;
        pos[j + 1] += (y - pos[j + 1]) * k;
        pos[j + 2] += (z - pos[j + 2]) * k;
      }
    }
    this.table.needsUpdate = true;
  }

  // where a stiff plate comes to rest on the dent: how far it moves (D) and how it turns (w)
  settle(q) {
    const { d, rest, wax } = this.sq;
    const { mid, inert } = this;
    const m = q * 6;
    const own = this.own[q];
    const step = Math.max(1, Math.floor(own.length / 1500));
    let [n, dx, dy, dz, tx, ty, tz] = [0, 0, 0, 0, 0, 0, 0];
    for (let k = 0; k < own.length; k += step) {
      const i = own[k];
      if (wax[i] < THIN) continue;
      const j = i * 3;
      const x = rest[j] - mid[m];
      const y = rest[j + 1] - mid[m + 1];
      const z = rest[j + 2] - mid[m + 2];
      dx += d[j];
      dy += d[j + 1];
      dz += d[j + 2];
      tx += y * d[j + 2] - z * d[j + 1];
      ty += z * d[j] - x * d[j + 2];
      tz += x * d[j + 1] - y * d[j];
      n++;
    }
    const I = inert;
    const out = SETTLED;
    n ||= 1;
    // It sinks into a dent freely, but it is stuck on: it hardly slides sideways, and it holds the swelling around a
    // dent down instead of being carried out by it.
    const [nx, ny, nz] = [mid[m + 3], mid[m + 4], mid[m + 5]];
    const o = (dx * nx + dy * ny + dz * nz) / n;
    const into = (o > 0 ? o * 0.2 : o) - o * GLIDE;
    out.D[0] = (dx / n) * GLIDE + nx * into;
    out.D[1] = (dy / n) * GLIDE + ny * into;
    out.D[2] = (dz / n) * GLIDE + nz * into;
    out.w[0] = clamp((I[m] * tx + I[m + 3] * ty + I[m + 4] * tz) * step, -1.2, 1.2);
    out.w[1] = clamp((I[m + 3] * tx + I[m + 1] * ty + I[m + 5] * tz) * step, -1.2, 1.2);
    out.w[2] = clamp((I[m + 4] * tx + I[m + 5] * ty + I[m + 2] * tz) * step, -1.2, 1.2);
    return out;
  }

  // put a sheet where its plate has come to rest
  place(q) {
    const { sq, mid, lift, salt, lean, size } = this;
    const { d, rest, rn } = sq;
    const n0 = sq.coatN;
    const mesh = this.sheets[q];
    const m = q * 6;
    const { D, w } = this.settle(q);
    const [nx, ny, nz] = [mid[m + 3], mid[m + 4], mid[m + 5]];
    // it sits a little crooked, more so the looser it is
    const loose = Math.min(1, lift[q]);
    const c = 0.35 + 1.1 * loose;
    const l = q * 3;
    const wx = w[0] + (ny * lean[l + 2] - nz * lean[l + 1]) * c;
    const wy = w[1] + (nz * lean[l] - nx * lean[l + 2]) * c;
    const wz = w[2] + (nx * lean[l + 1] - ny * lean[l]) * c;
    // and it lies on top: raised until the toy no longer pokes through
    let poke = 0;
    if (size[q] < 0.55) {
      const own = this.own[q];
      const step = Math.max(1, Math.floor(own.length / 60));
      for (let k = 0; k < own.length; k += step) {
        const j = own[k] * 3;
        if (n0[j] * nx + n0[j + 1] * ny + n0[j + 2] * nz < 0.6) continue;
        const x = rest[j] - mid[m];
        const y = rest[j + 1] - mid[m + 1];
        const z = rest[j + 2] - mid[m + 2];
        poke = Math.max(
          poke,
          (d[j] - D[0] - wy * z + wz * y) * nx +
            (d[j + 1] - D[1] - wz * x + wx * z) * ny +
            (d[j + 2] - D[2] - wx * y + wy * x) * nz,
        );
      }
    }
    const up = 0.001 + 0.007 * salt[q] + 0.022 * loose * salt[q] + Math.min(0.035, poke * 0.35);
    const angle = Math.hypot(wx, wy, wz);
    mesh.quaternion.identity();
    if (angle > 1e-5) mesh.quaternion.setFromAxisAngle(V.set(wx / angle, wy / angle, wz / angle), angle);
    mesh.quaternion.multiply(mesh.userData.turn);
    mesh.position.set(mid[m] + D[0] + nx * up, mid[m + 1] + D[1] + ny * up, mid[m + 2] + D[2] + nz * up);
    mesh.scale.setScalar(1);
    mesh.matrix.compose(mesh.position, mesh.quaternion, mesh.scale);
    // the squash of the whole toy, as in Squishy.step
    const s = sq.sq;
    if (Math.abs(s) > 1e-5) {
      const A = sq.axis;
      const e = 1 + s * 0.5;
      const g = -s * 1.5;
      SQUASH.set(
        e + g * A.x * A.x,
        g * A.x * A.y,
        g * A.x * A.z,
        0,
        g * A.y * A.x,
        e + g * A.y * A.y,
        g * A.y * A.z,
        0,
        g * A.z * A.x,
        g * A.z * A.y,
        e + g * A.z * A.z,
        0,
        0,
        0,
        0,
        1,
      );
      mesh.matrix.premultiply(SQUASH);
    }
    mesh.matrixWorldNeedsUpdate = true;
    // the soft toy gives way under the plate: nothing of it stands above the wax
    const pos = sq.g.attributes.position.array;
    const A = sq.axis;
    const hold = 1 - Math.min(1, sq.inflate * 5);
    for (const i of this.own[q]) {
      const j = i * 3;
      const rx = rest[j] - mid[m];
      const ry = rest[j + 1] - mid[m + 1];
      const rz = rest[j + 2] - mid[m + 2];
      let x = mid[m] + D[0] + nx * up + rx + wy * rz - wz * ry;
      let y = mid[m + 1] + D[1] + ny * up + ry + wz * rx - wx * rz;
      let z = mid[m + 2] + D[2] + nz * up + rz + wx * ry - wy * rx;
      const a = (x * A.x + y * A.y + z * A.z) * s * 1.5;
      x += x * s * 0.5 - A.x * a;
      y += y * s * 0.5 - A.y * a;
      z += z * s * 0.5 - A.z * a;
      // the plate holds what it is stuck to; the toy may only sink away under it
      const deep = Math.min(0, (pos[j] - x) * rn[j] + (pos[j + 1] - y) * rn[j + 1] + (pos[j + 2] - z) * rn[j + 2]);
      pos[j] += (x + rn[j] * deep - pos[j]) * hold;
      pos[j + 1] += (y + rn[j + 1] * deep - pos[j + 1]) * hold;
      pos[j + 2] += (z + rn[j + 2] * deep - pos[j + 2]) * hold;
    }
    mesh.material.userData.frost.value = Math.min(1, loose * 0.75 + Math.min(0.35, poke * 5));
  }

  // Piece q comes off. Hanging, it first swings out on its lower edge, still on the toy, then drops.
  breakOff(q, boost, hang = false) {
    const { sq, data } = this;
    const { wax } = sq;
    const own = this.own[q];
    const e = sq.mesh.matrixWorld.elements;
    const p = sq.g.attributes.position.array;
    let foot = own[0];
    let low = 1e9;
    for (const i of own) {
      const y = e[1] * p[i * 3] + e[5] * p[i * 3 + 1] + e[9] * p[i * 3 + 2];
      if (y < low && wax[i] >= THIN) {
        low = y;
        foot = i;
      }
    }
    if (!this.sheets[q]) {
      const m = this.chunk(q);
      if (m) {
        this.sheets[q] = m;
        sq.group.add(m);
        this.place(q);
      }
    }
    const mesh = this.sheets[q];
    for (let k = 0, n = hang ? 3 : 1; k < n; k++) this.crumbAt(own[Math.floor(Math.random() * own.length)], boost);
    for (const i of own) wax[i] = 0;
    this.gone[q] = 1;
    data[(5 * PIECES + q) * 4] = 1;
    // it is free all the way round
    for (const [, , k] of this.path[q]) this.reach[k] = data[(2 * PIECES + k) * 4 + 3] = 9;
    sq.waxDirty = true;
    this.sent();
    if (!mesh) return;
    this.sheets[q] = null;
    if (this.kind.crumbles) {
      // sand does not come off in sheets, it runs down in grains
      const n = Math.min(26, 6 + Math.round(this.size[q] * 60));
      for (let k = 0; k < n; k++) this.crumbAt(own[Math.floor(Math.random() * own.length)], 0.35, rnd(0.5, 1.3));
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
      return;
    }
    mesh.updateWorldMatrix(true, false);
    const world = mesh.matrixWorld.clone();
    mesh.removeFromParent();
    mesh.matrixAutoUpdate = true;
    world.decompose(mesh.position, mesh.quaternion, mesh.scale);
    mesh.scale.setScalar(1);
    mesh.renderOrder = 6;
    const dir = new T.Vector3(0, 1, 0).applyQuaternion(mesh.quaternion);
    const at = () => sq.mesh.localToWorld(new T.Vector3(p[foot * 3], p[foot * 3 + 1], p[foot * 3 + 2]));
    const bits = islands(mesh.geometry);
    if (!bits) {
      shell(mesh, dir, boost, hang ? { at, on: sq.group } : null);
      return;
    }
    mesh.geometry.dispose();
    for (const { g, at: mid } of bits) {
      const bit = new T.Mesh(g, mesh.material);
      bit.quaternion.copy(mesh.quaternion);
      bit.position.copy(mid.applyQuaternion(mesh.quaternion)).add(mesh.position);
      bit.castShadow = bit.receiveShadow = true;
      bit.renderOrder = 6;
      shell(bit, dir, boost);
    }
  }

  // Piece q as a solid sheet: the toy's triangles at rest, trimmed to the piece's edges, with a top, an underside and
  // broken sides. It stands on its own axes, with 'up' the way the piece faces.
  chunk(q) {
    const { sq, mid } = this;
    const { wax, wc, wa, rest, base } = sq;
    const ix = sq.g.index.array;
    const n0 = sq.coatN;
    const m = q * 6;
    const [ox, oy, oz] = [mid[m], mid[m + 1], mid[m + 2]];
    const dir = new T.Vector3(mid[m + 3], mid[m + 4], mid[m + 5]);
    if (dir.lengthSq() < 0.5) dir.set(0, 1, 0);
    const turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    const M = new T.Matrix4().makeRotationFromQuaternion(turn.clone().invert()).elements;
    const P = [];
    const Nn = [];
    const Co = [];
    const Wc = [];
    const Uv = [];
    const uv = sq.g.attributes.uv?.array;
    const Sh = [];
    const Up = []; // which layer this is: 0 at the bottom of the sheet, 1 at its top
    const { thick } = this;
    const At = [];
    // one corner: x y z, nx ny nz, the wax's r g b, how deep inside, how well it covers, the toy's r g b, u v
    const put = (c, top, side, deep) => {
      const l = 1 / (Math.sqrt(c[3] * c[3] + c[4] * c[4] + c[5] * c[5]) || 1);
      const nx = c[3] * l;
      const ny = c[4] * l;
      const nz = c[5] * l;
      const o = top ? thick * c[c.length - 1] : 0;
      const e = c.length - 4;
      const x = c[0] + c[e] * o - ox;
      const y = c[1] + c[e + 1] * o - oy;
      const z = c[2] + c[e + 2] * o - oz;
      P.push(M[0] * x + M[4] * y + M[8] * z, M[1] * x + M[5] * y + M[9] * z, M[2] * x + M[6] * y + M[10] * z);
      Nn.push(
        (M[0] * nx + M[4] * ny + M[8] * nz) * side,
        (M[1] * nx + M[5] * ny + M[9] * nz) * side,
        (M[2] * nx + M[6] * ny + M[10] * nz) * side,
      );
      Wc.push(c[6], c[7], c[8]);
      Co.push(c[11], c[12], c[13]);
      if (uv) Uv.push(c[14], c[15]);
      Sh.push(deep ?? c[9], c[10]);
      Up.push(top ? 1 : 0);
      At.push(c[0], c[1], c[2]);
    };
    const thin = sq.N > 20000 && this.tris[q].length > 2500; // no underside on the finest models
    const face = (a, b, c) => {
      put(a, 1, 1);
      put(b, 1, 1);
      put(c, 1, 1);
      if (thin) return;
      put(a, 0, -1);
      put(c, 0, -1);
      put(b, 0, -1);
    };
    // a broken side is flat, and faces away from the piece
    const wall = (a, b, inner) => {
      const out = V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(U.set(a[3], a[4], a[5]));
      if (out.x * (inner[0] - a[0]) + out.y * (inner[1] - a[1]) + out.z * (inner[2] - a[2]) > 0) {
        [a, b] = [b, a];
        out.negate();
      }
      const s = Nn.length;
      put(a, 0, 1, -1);
      put(b, 0, 1, -1);
      put(b, 1, 1, -1);
      put(a, 0, 1, -1);
      put(b, 1, 1, -1);
      put(a, 1, 1, -1);
      out.normalize();
      for (let k = s; k < s + 18; k += 3) {
        Nn[k] = M[0] * out.x + M[4] * out.y + M[8] * out.z;
        Nn[k + 1] = M[1] * out.x + M[5] * out.y + M[9] * out.z;
        Nn[k + 2] = M[2] * out.x + M[6] * out.y + M[10] * out.z;
      }
    };
    // the clear part of a see-through toy is lit more brightly than the rest, and its wax with it
    const clear = sq.def.parts?.find((o) => o.name === 'clear');
    const corners = new Map();
    const corner = (i) => {
      let c = corners.get(i);
      if (c) return c;
      const j = i * 3;
      let deep = 9;
      if (wax[i] < THIN && this.piece[i] === q) deep = -0.02;
      else for (const [cut, side] of this.path[q]) deep = Math.min(deep, this.outside(cut, i) * side);
      const veil = 1 - (1 - wa[i]) ** (0.3 + 0.65 * Math.min(wax[i], 2.5));
      c = [rest[j], rest[j + 1], rest[j + 2], n0[j], n0[j + 1], n0[j + 2], wc[j], wc[j + 1], wc[j + 2], deep - 0.0012, veil];
      c.push(base[j], base[j + 1], base[j + 2]);
      if (clear && i >= clear.v0 && i < clear.v1) for (const e of [6, 7, 8, 11, 12, 13]) c[e] *= 1.3;
      if (sq.hull) for (let e = 0; e < 3; e++) c[e] += sq.hull.out[j + e];
      if (uv) c.push(uv[i * 2], uv[i * 2 + 1]);
      const g = sq.hull ? sq.hull.n : sq.grow;
      c.push(g[j], g[j + 1], g[j + 2], Math.min(1, wax[i])); // thinner where little was painted on
      corners.set(i, c);
      return c;
    };
    for (const t of this.tris[q]) {
      const T3 = [corner(ix[t]), corner(ix[t + 1]), corner(ix[t + 2])];
      if (T3[0][9] >= 0 && T3[1][9] >= 0 && T3[2][9] >= 0) {
        face(T3[0], T3[1], T3[2]);
        continue;
      }
      const poly = [];
      const cut = [];
      let inner = null;
      for (let k = 0; k < 3; k++) {
        const a = T3[k];
        const b = T3[(k + 1) % 3];
        if (a[9] >= 0) poly.push((inner = a));
        if (a[9] >= 0 === b[9] >= 0) continue;
        const s = a[9] / (a[9] - b[9]);
        const mine = a[9] >= 0 ? a : b; // the colour of the wax on this side
        const c = a.map((v, e) => (e < 6 || e > 10 ? v + (b[e] - v) * s : mine[e]));
        c[9] = 0;
        poly.push(c);
        cut.push(c);
      }
      for (let k = 2; k < poly.length; k++) face(poly[0], poly[k - 1], poly[k]);
      if (cut.length === 2) wall(cut[0], cut[1], inner);
    }
    if (P.length < 36) return null;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(Co, 3));
    g.setAttribute('aWaxCol', new T.Float32BufferAttribute(Wc, 3));
    if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(Uv, 2));
    g.setAttribute('aSheet', new T.Float32BufferAttribute(Sh, 2));
    g.setAttribute('aUp', new T.Float32BufferAttribute(Up, 1));
    g.setAttribute('aAt', new T.Float32BufferAttribute(At, 3));
    const mesh = new T.Mesh(g, sheetMat(sq.mat, this));
    mesh.userData.turn = turn;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  // Everything off. Peeled by hand, cracks first race over the whole toy and then the sheets go in a quick ripple, a few
  // a frame; when the toy bursts it all happens at once.
  shed(boost, atOnce) {
    const heavy = this.sq.N > 20000;
    // whatever is still whole, such as the back, breaks up too
    const want = Math.min(PIECES, Math.max(atOnce ? (heavy ? 14 : 24) : 34, this.pieces + 12));
    this.peeling = { list: null, boost, want, tries: 0, most: !atOnce ? 44 : heavy ? 9 : 26 };
    if (!atOnce) return;
    while (!this.shatter());
    this.ripple(99);
  }
  // one more crack in the biggest piece left; true when there are enough
  shatter() {
    const { sq, peeling } = this;
    if (this.pieces >= peeling.want || peeling.tries++ > peeling.want * 2) return true;
    const weight = (k) => (this.gone[k] ? 0 : this.points[k] * this.size[k]);
    let q = 0;
    for (let k = 1; k < this.pieces; k++) if (weight(k) > weight(q)) q = k;
    const own = this.own[q];
    const i = own[Math.floor(Math.random() * own.length)] * 3;
    const n0 = sq.rn;
    const f = {
      ax: sq.rest[i],
      ay: sq.rest[i + 1],
      az: sq.rest[i + 2],
      r: Math.max(0.2, Math.min(0.8, this.size[q])),
      dir: { x: -n0[i], y: -n0[i + 1], z: -n0[i + 2] },
    };
    if (this.breakUp(q, f, 2)) for (const [, , k] of this.path[q]) this.reach[k] = 9;
    return false;
  }
  ripple(n) {
    const { sq, peeling } = this;
    if (!peeling.list) {
      if (n < 99) for (let k = 0; k < 4; k++) if (this.shatter()) break;
      if (n < 99 && this.pieces < peeling.want && peeling.tries <= peeling.want * 2) return;
      const left = [];
      for (let q = 0; q < this.pieces; q++) if (this.points[q] >= 4 && !this.gone[q]) left.push(q);
      // the ones in front are the ones you see fall
      const v = new T.Vector3();
      const z = left.map((q) => v.fromArray(this.mid, q * 6 + 3).transformDirection(sq.mesh.matrixWorld).z);
      const order = left.map((_, k) => k).sort((a, b) => z[b] - z[a]);
      peeling.list = order.slice(0, peeling.most).map((k) => left[k]);
    }
    for (const q of peeling.list.splice(0, n)) this.breakOff(q, peeling.boost);
    if (peeling.list.length) return;
    sq.wax.fill(0);
    this.layers = [];
    this.clear();
    sq.waxDirty = true;
  }
}

export { WaxShell };
