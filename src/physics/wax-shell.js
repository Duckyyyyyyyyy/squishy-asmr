// The thin shell a coat of wax makes, modelled on real squishies with four or five coats of wax.
// It starts as one whole skin. When a press bends a piece more than wax can bend, that piece snaps in two along a long
// curved cut: around the finger, straight out from it, or along an edge of the toy. A cut only runs through the piece
// it broke, so new cracks stop at older ones, as they do in real wax. The pieces stay on the toy, stiff, a little
// crooked and riding over each other; the more they are worked the looser they get, until they hang off and drop.
import * as T from '../lib/three.js';
import { clamp, rnd, smooth } from '../lib/util.js';
import { crumb, shell } from '../render/particles.js';
import { PIECES, WAX_THICK } from '../render/wax-glsl.js';

const ROWS = 6; // of the table the shader reads: four about each cut, two about each piece
const THIN = 0.04; // less wax than this does not count
const RACE = 4.5; // how fast a crack runs over the toy
const DEEPEST = 15; // cuts within cuts; the shader follows no more than 16
const TURNED = 0.2; // how the way a point faces counts as a distance (also in the shader)

const tri = (x) => Math.abs(x - Math.floor(x) - 0.5) - 0.25;
// takes the ruler-straightness out of the cuts; the same as wxWarp in the shader
function warp(x, y, z, o) {
  o[0] = x + 0.05 * tri(y * 1.9 + 0.1) + 0.006 * tri(y * 17 + 0.6);
  o[1] = y + 0.05 * tri(z * 1.9 + 0.7) + 0.006 * tri(z * 17 + 0.1);
  o[2] = z + 0.05 * tri(x * 1.9 + 0.4) + 0.006 * tri(x * 17 + 0.5);
  return o;
}
const W = [0, 0, 0];

class WaxShell {
  /** @param {import('./squishy.js').Squishy} sq */
  constructor(sq) {
    this.sq = sq;
    const { N, rest } = sq;
    this.data = new Float32Array(PIECES * ROWS * 4);
    this.table = new T.DataTexture(this.data, PIECES, ROWS, T.RGBAFormat, T.FloatType);
    this.uniforms = { uShards: { value: this.table }, uAny: { value: 0 } };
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
    this.lean = new Float32Array(PIECES * 3); // how crooked it sits
    this.mid = new Float32Array(PIECES * 6); // middle and facing
    this.sum = new Float32Array(PIECES * 7);
    this.turns = new Float32Array(PIECES * 3);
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
    this.soft = clamp(long * 2.6, 0.05, 0.15);
    this.clock = 0;
    this.press = 0;
    this.wasPressed = false;
    this.clear();
  }

  // whole again, with no cracks
  clear() {
    const { data } = this;
    data.fill(0);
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
    this.stiff[0] = 0;
    this.nextSplit = this.lastFall = 0;
    this.left = 0;
    this.easy = 1;
    this.peeling = null;
    this.sent();
  }
  sent() {
    this.uniforms.uAny.value = this.cuts;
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

  // how far point i is outside a cut; below 0 is inside. A cut is a big ball, but only on the side facing the finger.
  outside(c, i) {
    const j = i * 3;
    const w = this.warped;
    const n0 = this.sq.rn;
    return Math.max(
      Math.hypot(w[j] - c[0], w[j + 1] - c[1], w[j + 2] - c[2]) - c[3],
      (c[7] - (n0[j] * c[4] + n0[j + 1] * c[5] + n0[j + 2] * c[6])) * TURNED,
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
    this.sent();
    return r;
  }

  measure(q) {
    const { mid, sq } = this;
    const n0 = sq.g.attributes.aN0.array;
    const own = this.own[q];
    const m = q * 6;
    mid.fill(0, m, m + 6);
    for (const i of own)
      for (let k = 0; k < 3; k++) {
        mid[m + k] += sq.rest[i * 3 + k];
        mid[m + 3 + k] += n0[i * 3 + k];
      }
    for (let k = 0; k < 3; k++) mid[m + k] /= own.length || 1;
    const l = Math.hypot(mid[m + 3], mid[m + 4], mid[m + 5]) || 1;
    for (let k = 3; k < 6; k++) mid[m + k] /= l;
    let far = 0;
    for (const i of own)
      far += (sq.rest[i * 3] - mid[m]) ** 2 + (sq.rest[i * 3 + 1] - mid[m + 1]) ** 2 + (sq.rest[i * 3 + 2] - mid[m + 2]) ** 2;
    this.size[q] = Math.sqrt(far / (own.length || 1)) * 1.4;
    // small pieces are stiff; a very big one still gives with the toy
    this.stiff[q] = 0.95 * (1 - smooth(0.3, 0.6, this.size[q]));
    this.grip[q] = rnd(0.6, 2.2);
    this.salt[q] = Math.random();
    const n = new T.Vector3(mid[m + 3], mid[m + 4], mid[m + 5]);
    const lean = new T.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).cross(n).normalize();
    lean.multiplyScalar(rnd(0.08, 0.24)).toArray(this.lean, q * 3);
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
        this.left = this.cuts ? 6 : 8;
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
      if (this.left > 0 && this.clock > this.nextSplit) this.snap(fingers, events);
      // a small dent works less wax at once, so it works it harder
      this.loosen(dt * clamp(0.52 / fingers[0].r, 1, 1.6), events);
    }
    this.wasPressed = pressing;
    if (changed) this.sent();
  }

  // how much each piece is being bent: how unevenly the toy under it has tilted
  bend(fingers) {
    const { sq, st, piece, strain } = this;
    const { N, rest, rn, wax } = sq;
    const nor = sq.g.attributes.normal.array;
    const n0 = sq.g.attributes.aN0.array;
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
      if (gone[q] || points[q] < 16 || size[q] < 0.09) continue;
      const over = strain[q] / (0.1 + 0.012 / size[q]);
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
    // a gently curved cut through a point, with m across it
    const line = (at, m) => {
      const R = curve();
      const c = at.clone().addScaledVector(m, R);
      // seen from inside the ball or outside, the cut is the same line
      return [c.x, c.y, c.z, Math.abs(R), n.x, n.y, n.z, -0.15];
    };
    let best = null;
    let most = 0;
    for (let k = 0; k < 14; k++) {
      const s = some[Math.floor(Math.random() * some.length)] * 3;
      const at = new T.Vector3(warped[s], warped[s + 1], warped[s + 2]);
      let c;
      let like = 1;
      const kind = k % 7;
      if (kind < 3) {
        // around the finger
        const o = F.clone().addScaledVector(across(), r * rnd(0.05, 0.45));
        c = [o.x, o.y, o.z, r * rnd(0.42, 1.15), n.x, n.y, n.z, -0.15];
        like = 1.15;
      } else if (kind < 5) {
        c = line(F.clone().addScaledVector(across(), rnd(0, 0.08)), across());
      } else if (kind < 6) {
        // out from the finger, through this piece
        const m = at.clone().sub(F).cross(n).normalize();
        if (m.lengthSq() < 0.5) continue;
        c = line(at, m);
      } else {
        // along an edge of the toy, where the face turns away
        c = [F.x, F.y, F.z, r * rnd(1.3, 1.9), n.x, n.y, n.z, rnd(0.35, 0.75)];
        like = 0.9;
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

  // Wax is stiff: a small piece moves as one flat plate instead of following the dent, and its facing goes with it.
  stiffen() {
    if (!this.cuts) return;
    const { sq, sum, piece, data, gone, stiff, mid, turns: turn, lift, salt, lean } = this;
    const { N, rest, rn, wax } = sq; // raised along the broad shape, so seams stay shut
    const pos = sq.g.attributes.position.array;
    const nor = sq.g.attributes.normal.array;
    const n0 = sq.g.attributes.aN0.array;
    sum.fill(0);
    for (let i = 0; i < N; i++) {
      if (wax[i] < THIN) continue;
      const s = piece[i] * 7;
      const j = i * 3;
      sum[s] += pos[j] - rest[j];
      sum[s + 1] += pos[j + 1] - rest[j + 1];
      sum[s + 2] += pos[j + 2] - rest[j + 2];
      sum[s + 3] += nor[j] - n0[j];
      sum[s + 4] += nor[j + 1] - n0[j + 1];
      sum[s + 5] += nor[j + 2] - n0[j + 2];
      sum[s + 6]++;
    }
    for (let q = 0; q < this.pieces; q++) {
      const s = q * 7;
      const n = sum[s + 6] || 1;
      for (let k = 0; k < 6; k++) sum[s + k] /= n;
      const m = q * 6 + 3;
      const [tx, ty, tz] = [clamp(sum[s + 3], -1, 1), clamp(sum[s + 4], -1, 1), clamp(sum[s + 5], -1, 1)];
      turn[q * 3] = mid[m + 1] * tz - mid[m + 2] * ty;
      turn[q * 3 + 1] = mid[m + 2] * tx - mid[m] * tz;
      turn[q * 3 + 2] = mid[m] * ty - mid[m + 1] * tx;
      const tip = Math.hypot(tx, ty, tz);
      const loose = Math.min(1, lift[q]);
      const row = (4 * PIECES + q) * 4;
      for (let k = 0; k < 3; k++)
        data[row + k] = sum[s + 3 + k] + lean[q * 3 + k] * (0.45 + 0.55 * loose) * (1 - smooth(0.5, 0.8, this.size[q]));
      // how high it stands: the higher of two neighbours slides over the other
      data[row + 3] = 0.013 * salt[q] + 0.026 * (0.1 + 0.9 * salt[q]) * Math.min(1, loose * 0.7 + tip * 1.7);
      const more = (5 * PIECES + q) * 4;
      data[more + 1] = gone[q] ? 0 : Math.min(1, loose * 0.75 + (this.size[q] < 0.6 ? tip * 0.35 : 0));
      data[more + 2] = stiff[q];
    }
    for (let i = 0; i < N; i++) {
      const q = piece[i];
      if (wax[i] < THIN || gone[q] || !stiff[q]) continue;
      const k = stiff[q] * smooth(0, this.soft, this.edge[i]);
      if (k <= 0) continue;
      const j = i * 3;
      const s = q * 7;
      const m = q * 6;
      const x = rest[j] - mid[m];
      const y = rest[j + 1] - mid[m + 1];
      const z = rest[j + 2] - mid[m + 2];
      const a = turn[q * 3];
      const b = turn[q * 3 + 1];
      const c = turn[q * 3 + 2];
      const up = data[(4 * PIECES + q) * 4 + 3];
      pos[j] += (rest[j] + sum[s] + b * z - c * y + rn[j] * up - pos[j]) * k;
      pos[j + 1] += (rest[j + 1] + sum[s + 1] + c * x - a * z + rn[j + 1] * up - pos[j + 1]) * k;
      pos[j + 2] += (rest[j + 2] + sum[s + 2] + a * y - b * x + rn[j + 2] * up - pos[j + 2]) * k;
    }
    this.table.needsUpdate = true;
  }

  // Piece q comes off as a solid sheet. Hanging, it first swings out on its lower edge, still on the toy, then drops.
  breakOff(q, boost, hang = false) {
    const { sq, data } = this;
    const { wax, wa } = sq;
    const made = this.chunk(q);
    const own = this.own[q];
    const e = sq.mesh.matrixWorld.elements;
    const p = sq.g.attributes.position.array;
    let see = 0;
    let foot = own[0];
    let low = 1e9;
    for (const i of own) {
      see += wa[i];
      const y = e[1] * p[i * 3] + e[5] * p[i * 3 + 1] + e[9] * p[i * 3 + 2];
      if (y < low && wax[i] >= THIN) {
        low = y;
        foot = i;
      }
    }
    for (let k = 0, n = hang ? 3 : 1; k < n; k++) this.crumbAt(own[Math.floor(Math.random() * own.length)], boost);
    for (const i of own) wax[i] = 0;
    this.gone[q] = 1;
    data[(5 * PIECES + q) * 4] = 1;
    // it is free all the way round
    for (const [, , k] of this.path[q]) this.reach[k] = data[(2 * PIECES + k) * 4 + 3] = 9;
    sq.waxDirty = true;
    this.sent();
    if (!made) return;
    const at = () => sq.mesh.localToWorld(new T.Vector3(p[foot * 3], p[foot * 3 + 1], p[foot * 3 + 2]));
    shell(made.g, made.at, made.turn, made.dir, boost, see / own.length < 0.6, hang ? { at, on: sq.group } : null);
  }

  // the piece's triangles, trimmed to its edges, with a top, an underside and broken sides
  chunk(q) {
    const { sq } = this;
    const { wax, wc } = sq;
    const ix = sq.g.index.array;
    const pos = sq.g.attributes.position.array;
    const nor = sq.g.attributes.normal.array;
    // its middle and the way it faces
    const at = new T.Vector3();
    const dir = new T.Vector3();
    let n = 0;
    for (const i of this.own[q]) {
      if (wax[i] < THIN) continue;
      at.x += pos[i * 3];
      at.y += pos[i * 3 + 1];
      at.z += pos[i * 3 + 2];
      dir.x += nor[i * 3];
      dir.y += nor[i * 3 + 1];
      dir.z += nor[i * 3 + 2];
      n++;
    }
    if (n < 3) return null;
    at.divideScalar(n);
    if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0);
    dir.normalize();
    // stood on its own axes, with 'up' the way the piece faced
    const turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
    const M = new T.Matrix4().makeRotationFromQuaternion(turn.clone().invert()).elements;
    const P = [];
    const Nn = [];
    const Co = [];
    // one corner: c is x y z, nx ny nz, r g b
    const put = (c, down, side, pale) => {
      const l = 1 / (Math.sqrt(c[3] * c[3] + c[4] * c[4] + c[5] * c[5]) || 1);
      const nx = c[3] * l;
      const ny = c[4] * l;
      const nz = c[5] * l;
      const o = 0.004 - down * WAX_THICK;
      const x = c[0] + nx * o - at.x;
      const y = c[1] + ny * o - at.y;
      const z = c[2] + nz * o - at.z;
      P.push(M[0] * x + M[4] * y + M[8] * z, M[1] * x + M[5] * y + M[9] * z, M[2] * x + M[6] * y + M[10] * z);
      Nn.push(
        (M[0] * nx + M[4] * ny + M[8] * nz) * side,
        (M[1] * nx + M[5] * ny + M[9] * nz) * side,
        (M[2] * nx + M[6] * ny + M[10] * nz) * side,
      );
      for (let k = 6; k < 9; k++) Co.push((c[k] + (0.9 - c[k]) * pale) * 0.88);
    };
    const heavy = sq.N > 20000; // the underside of a finely modelled sheet is hardly seen
    const face = (a, b, c) => {
      put(a, 0, 1, 0.3);
      put(b, 0, 1, 0.3);
      put(c, 0, 1, 0.3);
      if (heavy) return;
      put(a, 1, -1, 0.42);
      put(c, 1, -1, 0.42);
      put(b, 1, -1, 0.42);
    };
    // a broken side is flat: all six corners face the way the two triangles do
    const wall = (a, b) => {
      const s = P.length;
      put(a, 0, 1, 0.55);
      put(a, 1, 1, 0.55);
      put(b, 0, 1, 0.55);
      put(b, 0, 1, 0.55);
      put(a, 1, 1, 0.55);
      put(b, 1, 1, 0.55);
      const [ux, uy, uz] = [P[s + 3] - P[s], P[s + 4] - P[s + 1], P[s + 5] - P[s + 2]];
      const [vx, vy, vz] = [P[s + 6] - P[s], P[s + 7] - P[s + 1], P[s + 8] - P[s + 2]];
      const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const l = 1 / (Math.hypot(x, y, z) || 1);
      for (let k = s; k < s + 18; k += 3) {
        Nn[k] = x * l;
        Nn[k + 1] = y * l;
        Nn[k + 2] = z * l;
      }
    };
    const corners = new Map();
    const corner = (i) => {
      let c = corners.get(i);
      if (c) return c;
      const j = i * 3;
      let deep = 9;
      if (wax[i] < THIN && this.piece[i] === q) deep = -0.02;
      else for (const [cut, side] of this.path[q]) deep = Math.min(deep, this.outside(cut, i) * side);
      c = [pos[j], pos[j + 1], pos[j + 2], nor[j], nor[j + 1], nor[j + 2], wc[j], wc[j + 1], wc[j + 2], deep];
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
      for (let k = 0; k < 3; k++) {
        const a = T3[k];
        const b = T3[(k + 1) % 3];
        if (a[9] >= 0) poly.push(a);
        if (a[9] >= 0 === b[9] >= 0) continue;
        const s = a[9] / (a[9] - b[9]);
        const mine = a[9] >= 0 ? a : b; // the colour of the wax on this side
        const c = a.map((v, e) => (e < 6 ? v + (b[e] - v) * s : mine[e]));
        poly.push(c);
        cut.push(c);
      }
      for (let k = 2; k < poly.length; k++) face(poly[0], poly[k - 1], poly[k]);
      if (cut.length === 2) wall(cut[0], cut[1]);
    }
    if (P.length < 36) return null;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(Co, 3));
    const { matrixWorld } = sq.mesh;
    return {
      g,
      at: at.applyMatrix4(matrixWorld),
      dir: dir.transformDirection(matrixWorld),
      turn: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(matrixWorld)).multiply(turn),
    };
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
    this.clear();
    sq.waxDirty = true;
  }
}

export { WaxShell };
