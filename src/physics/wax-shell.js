// The hard shell a coat of wax makes. The toy's surface is divided into 12 big plates and each plate into 8 shards.
// Wax does not bend: a press cracks it into plates, the plate under the finger shatters into shards, the next presses
// shatter its neighbours, and shards that are already loose drop off as solid chunks.
import * as T from '../lib/three.js';
import { clamp, rnd, smooth } from '../lib/util.js';
import { crumb, shell } from '../render/particles.js';
import { PLATES, SHARDS } from '../render/wax-glsl.js';

const ALL = PLATES * SHARDS;
const ROWS = 4; // of the table the shader reads: seeds, tilts, first crack, second crack
const THICK = 0.034;
const THIN = 0.04; // less wax than this does not count
const RACE = 5; // how fast a crack runs over the toy
const SHATTER = 0.13; // seconds between a plate cracking and the finger going through it

const tri = (x) => Math.abs(x - Math.floor(x) - 0.5) - 0.25;
// kinks the cuts between shards; the same as wxWarp in the shader, so holes and chunks match the drawn cracks
function warp(x, y, z, o) {
  o[0] = x + 0.15 * tri(y * 2.3 + 0.1) + 0.055 * tri(z * 6.1 + 0.3) + 0.012 * tri(y * 23 + 0.6);
  o[1] = y + 0.15 * tri(z * 2.3 + 0.7) + 0.055 * tri(x * 6.1 + 0.2) + 0.012 * tri(z * 23 + 0.1);
  o[2] = z + 0.15 * tri(x * 2.3 + 0.4) + 0.055 * tri(y * 6.1 + 0.9) + 0.012 * tri(x * 23 + 0.5);
  return o;
}
const W = [0, 0, 0];

class WaxShell {
  /** @param {import('./squishy.js').Squishy} sq */
  constructor(sq) {
    this.sq = sq;
    const { N } = sq;
    this.data = new Float32Array(ALL * ROWS * 4);
    this.table = new T.DataTexture(this.data, ALL, ROWS, T.RGBAFormat, T.FloatType);
    this.uniforms = {
      uBig: { value: Array.from({ length: PLATES }, () => new T.Vector4(99, 99, 99, 0)) },
      uShards: { value: this.table },
      uAny: { value: 0 },
    };
    this.plate = new Uint8Array(N); // which plate and which shard each point is in
    this.shard = new Uint8Array(N);
    this.inPlate = new Float32Array(N); // 0 at the edge of its plate or shard, 1 well inside
    this.inShard = new Float32Array(N);
    this.warped = new Float32Array(N * 3);
    this.seed = new Float32Array(ALL * 3);
    this.stage = new Uint8Array(PLATES);
    this.gone = new Uint8Array(ALL);
    this.stressP = new Float32Array(PLATES);
    this.stressS = new Float32Array(ALL);
    this.points = new Uint16Array(PLATES); // points with wax on them
    this.pointsS = new Uint16Array(ALL);
    this.movedAt = new Int32Array(PLATES);
    this.since = new Float32Array(PLATES);
    this.lastFall = new Float32Array(PLATES);
    this.nFall = new Uint8Array(PLATES);
    this.wobble = new Float32Array(ALL * 3); // how crooked each shard sits once loose
    this.sum = new Float32Array(ALL * 7);
    this.mid = new Float32Array(ALL * 6); // middle and facing of every shard, then of every plate
    this.midP = new Float32Array(PLATES * 6);
    this.press = 0;
    this.pressT = 0;
    this.clock = 0;
    this.wasPressed = false;
    this.peeling = null;
    this.cut();
  }

  // divide the surface; every dip breaks along new lines
  cut() {
    const { N, rest } = this.sq;
    const { plate, shard, warped, seed } = this;
    for (let i = 0; i < N; i++) {
      warp(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2], W);
      warped[i * 3] = W[0];
      warped[i * 3 + 1] = W[1];
      warped[i * 3 + 2] = W[2];
    }
    const every = Math.max(1, Math.floor(N / 6000));
    const some = [];
    for (let i = Math.floor(Math.random() * every); i < N; i += every) some.push(i);
    const big = this.spread(some, PLATES, 0.3);
    big.forEach((s, p) => this.uniforms.uBig.value[p].set(s[0], s[1], s[2], 0));
    const nearest = (i, list, from, n) => {
      let best = 0;
      let bd = 1e9;
      for (let k = 0; k < n; k++) {
        const j = (from + k) * 3;
        const d =
          (warped[i * 3] - list[j]) ** 2 + (warped[i * 3 + 1] - list[j + 1]) ** 2 + (warped[i * 3 + 2] - list[j + 2]) ** 2;
        if (d < bd) {
          bd = d;
          best = k;
        }
      }
      return best;
    };
    const flat = big.flat();
    this.big = flat;
    for (let i = 0; i < N; i++) plate[i] = nearest(i, flat, 0, PLATES);
    seed.fill(99);
    for (let p = 0; p < PLATES; p++) {
      const own = some.filter((i) => plate[i] === p);
      this.spread(own, SHARDS, 0.42).forEach((s, k) => seed.set(s, (p * SHARDS + k) * 3));
    }
    for (let i = 0; i < N; i++) shard[i] = plate[i] * SHARDS + nearest(i, seed, plate[i] * SHARDS, SHARDS);
    const n0 = this.sq.g.attributes.aN0.array;
    const middle = (of, out) => {
      out.fill(0);
      const count = new Float32Array(out.length / 6);
      for (let i = 0; i < N; i++) {
        const q = of[i] * 6;
        for (let k = 0; k < 3; k++) {
          out[q + k] += rest[i * 3 + k];
          out[q + 3 + k] += n0[i * 3 + k];
        }
        count[of[i]]++;
      }
      for (let q = 0; q < count.length; q++) {
        for (let k = 0; k < 3; k++) out[q * 6 + k] /= count[q] || 1;
        const l = Math.hypot(out[q * 6 + 3], out[q * 6 + 4], out[q * 6 + 5]) || 1;
        for (let k = 3; k < 6; k++) out[q * 6 + k] /= l;
      }
    };
    middle(shard, this.mid);
    middle(plate, this.midP);
    for (let i = 0; i < N; i++) {
      const eB = this.toPlateEdge(i, plate[i]);
      this.inPlate[i] = smooth(0, 0.14, eB);
      this.inShard[i] = smooth(0, 0.05, Math.min(eB, this.toShardEdge(i, shard[i])));
    }
    // the points of each shard, and the triangles that touch it
    const own = (this.own = Array.from({ length: ALL }, () => []));
    for (let i = 0; i < N; i++) own[shard[i]].push(i);
    const ix = this.sq.g.index.array;
    const lists = (this.tris = Array.from({ length: ALL }, () => []));
    for (let t = 0; t < ix.length; t += 3) {
      const a = shard[ix[t]];
      const b = shard[ix[t + 1]];
      const c = shard[ix[t + 2]];
      lists[a].push(t);
      if (b !== a) lists[b].push(t);
      if (c !== a && c !== b) lists[c].push(t);
    }
    for (let q = 0; q < ALL; q++) {
      this.data.set([seed[q * 3], seed[q * 3 + 1], seed[q * 3 + 2], 0], q * 4);
      const n = new T.Vector3(this.mid[q * 6 + 3], this.mid[q * 6 + 4], this.mid[q * 6 + 5]);
      const lean = new T.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).cross(n).normalize();
      lean.multiplyScalar(rnd(0.03, 0.13)).toArray(this.wobble, q * 3);
    }
    this.clear();
  }

  // k points spread evenly over the given ones, then nudged so the pieces come in different sizes
  spread(ids, k, nudge) {
    const { warped } = this;
    const out = [];
    const near = new Float32Array(ids.length).fill(1e9);
    let at = Math.floor(Math.random() * ids.length);
    for (let n = 0; n < k && n < ids.length; n++) {
      const j = ids[at] * 3;
      out.push([warped[j], warped[j + 1], warped[j + 2]]);
      let far = 0;
      for (let q = 0; q < ids.length; q++) {
        const i = ids[q] * 3;
        const d = (warped[i] - warped[j]) ** 2 + (warped[i + 1] - warped[j + 1]) ** 2 + (warped[i + 2] - warped[j + 2]) ** 2;
        if (d < near[q]) near[q] = d;
        if (near[q] > near[far]) far = q;
      }
      at = far;
    }
    const gap = Math.sqrt(near.reduce((a, b) => Math.max(a, b), 0));
    for (const s of out) for (let c = 0; c < 3; c++) s[c] += rnd(-1, 1) * gap * nudge;
    while (out.length < k) out.push([99, 99, 99]);
    return out;
  }

  // how far point i is inside plate p, or inside shard q of its plate; below 0 outside
  toPlateEdge(i, p) {
    return this.toEdge(i, this.big, 0, PLATES, p);
  }
  toShardEdge(i, q) {
    const from = q - (q % SHARDS);
    return this.toEdge(i, this.seed, from, SHARDS, q - from);
  }
  toEdge(i, list, from, n, own) {
    const x = this.warped[i * 3];
    const y = this.warped[i * 3 + 1];
    const z = this.warped[i * 3 + 2];
    const a = (from + own) * 3;
    const ax = list[a];
    const ay = list[a + 1];
    const az = list[a + 2];
    let e = 9;
    for (let k = 0; k < n; k++) {
      const b = (from + k) * 3;
      if (k === own || list[b] > 90) continue;
      const dx = ax - list[b];
      const dy = ay - list[b + 1];
      const dz = az - list[b + 2];
      const l = Math.hypot(dx, dy, dz) || 1;
      e = Math.min(
        e,
        ((x - (ax + list[b]) / 2) * dx + (y - (ay + list[b + 1]) / 2) * dy + (z - (az + list[b + 2]) / 2) * dz) / l,
      );
    }
    return e;
  }

  // whole again, with no cracks
  clear() {
    for (let p = 0; p < PLATES; p++) this.setStage(p, 0);
    this.gone.fill(0);
    for (let q = 0; q < ALL; q++) this.data[q * 4 + 3] = 0;
    this.data.fill(0, ALL * 4);
    this.stressP.fill(0);
    this.stressS.fill(0);
    this.lastFall.fill(-9);
    this.movedAt.fill(-1);
    this.sent();
  }
  setStage(p, s) {
    this.stage[p] = s;
    this.uniforms.uBig.value[p].w = s;
  }
  sent() {
    this.uniforms.uAny.value = Math.max(...this.stage);
    this.table.needsUpdate = true;
  }
  // new wax where a shard had fallen off
  heal(q) {
    if (!this.gone[q]) return;
    this.gone[q] = 0;
    this.data[q * 4 + 3] = 0;
    this.table.needsUpdate = true;
  }

  // the plate a finger is on
  under(x, y, z) {
    warp(x, y, z, W);
    let best = 0;
    let bd = 1e9;
    for (let p = 0; p < PLATES; p++) {
      const d = (W[0] - this.big[p * 3]) ** 2 + (W[1] - this.big[p * 3 + 1]) ** 2 + (W[2] - this.big[p * 3 + 2]) ** 2;
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    return best;
  }

  // called once a frame with the stress the last steps left behind
  frame(dt, fingers, events) {
    this.clock += dt;
    if (this.peeling) this.ripple(5);
    const pressing = fingers.length > 0;
    if (pressing && !this.wasPressed) {
      this.press++;
      this.pressT = this.clock;
      this.nFall.fill(0);
    }
    this.wasPressed = pressing;
    let changed = false;
    const touched = pressing ? fingers.map((f) => this.under(f.ax, f.ay, f.az)) : [];
    for (let p = 0; p < PLATES; p++) {
      if (this.points[p] < 8) {
        if (this.stage[p]) {
          this.setStage(p, 0);
          for (let q = p * SHARDS; q < (p + 1) * SHARDS; q++) this.heal(q);
          this.sq.waxDirty = changed = true;
        }
        this.stressP[p] = 0;
        continue;
      }
      // cracks that are still running
      for (const row of [2, 3]) {
        const w = (row * ALL + p) * 4 + 3;
        if (this.stage[p] >= row - 1 && this.data[w] < 3) {
          this.data[w] += dt * RACE;
          changed = true;
        }
      }
      if (pressing && this.stressP[p] > this.points[p] * 0.03 && this.stage[p] < 2) {
        const f = this.nearestFinger(p, fingers);
        const away = Math.hypot(this.midP[p * 6] - f.ax, this.midP[p * 6 + 1] - f.ay, this.midP[p * 6 + 2] - f.az);
        const fresh = this.movedAt[p] !== this.press;
        const through = touched.includes(p) && this.stage[p] === 1 && this.clock - this.since[p] > SHATTER;
        if ((fresh && this.clock - this.pressT > (away - 0.3) / RACE) || through) {
          this.crack(p, f);
          events.push(['crack', p]);
          changed = true;
        }
      }
      this.stressP[p] = 0;
    }
    if (pressing) this.drop(dt, events);
    this.stressS.fill(0);
    if (changed) this.sent();
  }

  nearestFinger(p, fingers) {
    const d = (f) => (this.midP[p * 6] - f.ax) ** 2 + (this.midP[p * 6 + 1] - f.ay) ** 2 + (this.midP[p * 6 + 2] - f.az) ** 2;
    return fingers.reduce((a, b) => (d(b) < d(a) ? b : a));
  }

  crack(p, f) {
    const s = this.stage[p] + 1;
    this.setStage(p, s);
    this.data.set([f.ax, f.ay, f.az, 0.12], ((s + 1) * ALL + p) * 4);
    this.movedAt[p] = this.press;
    this.since[p] = this.clock;
    // crumbs spring from the new cracks
    const { sq } = this;
    const edge = s === 1 ? this.inPlate : this.inShard;
    let left = s === 1 ? 5 : 9;
    for (let tries = 0; tries < 400 && left; tries++) {
      const i = Math.floor(Math.random() * sq.N);
      if (this.plate[i] !== p || edge[i] > 0.25 || sq.wax[i] < THIN) continue;
      if (Math.hypot(sq.rest[i * 3] - f.ax, sq.rest[i * 3 + 1] - f.ay, sq.rest[i * 3 + 2] - f.az) > 0.6) continue;
      this.crumbAt(i, 1);
      left--;
    }
  }

  crumbAt(i, boost, size = 1) {
    const { sq } = this;
    const p = sq.g.attributes.position.array;
    const n = sq.g.attributes.normal.array;
    const at = sq.mesh.localToWorld(new T.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]));
    const out = new T.Vector3(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]).transformDirection(sq.mesh.matrixWorld);
    at.addScaledVector(out, 0.01);
    out.multiplyScalar(rnd(0.25, 0.9) * boost).add(new T.Vector3(rnd(-0.3, 0.3), rnd(0.1, 0.8) * boost, rnd(-0.3, 0.3)));
    const c = new T.Color(sq.wc[i * 3], sq.wc[i * 3 + 1], sq.wc[i * 3 + 2]).lerp(new T.Color(0.9, 0.9, 0.9), rnd(0.04, 0.22));
    crumb(at, out, c, size * rnd(0.008, 0.026) * (Math.random() < 0.15 ? 1.8 : 1));
  }

  // loose shards under the finger let go, a few on each press
  drop(dt, events) {
    for (let q = 0; q < ALL; q++) {
      const p = Math.floor(q / SHARDS);
      if (this.stage[p] < 2 || this.movedAt[p] === this.press || this.gone[q] || this.pointsS[q] < 4) continue;
      if (this.stressS[q] <= this.pointsS[q] * 0.06) continue;
      if (this.clock - this.lastFall[p] < 0.12 || this.nFall[p] >= 3 || Math.random() > dt * 8) continue;
      this.lastFall[p] = this.clock;
      this.nFall[p]++;
      this.breakOff(q, 1);
      events.push(['fall', q]);
    }
  }

  // Wax is stiff: a loose shard moves as one flat piece instead of following the dent, and its facing goes with it.
  stiffen() {
    if (!this.uniforms.uAny.value) return;
    const { sq, sum, stage, plate, shard, data, gone } = this;
    const { N, rest, wax } = sq;
    const pos = sq.g.attributes.position.array;
    const nor = sq.g.attributes.normal.array;
    const n0 = sq.g.attributes.aN0.array;
    sum.fill(0);
    // a plate that is only cracked is kept in the slot of its first shard
    const slot = (i) => (stage[plate[i]] > 1 ? shard[i] : plate[i] * SHARDS);
    for (let i = 0; i < N; i++) {
      if (!stage[plate[i]] || wax[i] < THIN) continue;
      const s = slot(i) * 7;
      const j = i * 3;
      sum[s] += pos[j] - rest[j];
      sum[s + 1] += pos[j + 1] - rest[j + 1];
      sum[s + 2] += pos[j + 2] - rest[j + 2];
      sum[s + 3] += nor[j] - n0[j];
      sum[s + 4] += nor[j + 1] - n0[j + 1];
      sum[s + 5] += nor[j + 2] - n0[j + 2];
      sum[s + 6]++;
    }
    const turn = this.turns || (this.turns = new Float32Array(ALL * 3));
    for (let q = 0; q < ALL; q++) {
      const p = Math.floor(q / SHARDS);
      if (!stage[p]) continue;
      const s = q * 7;
      const n = sum[s + 6];
      const loose = stage[p] > 1;
      if (n) {
        for (let k = 0; k < 6; k++) sum[s + k] /= n;
        const M = loose ? this.mid : this.midP;
        const m = (loose ? q : p) * 6 + 3;
        const [tx, ty, tz] = [clamp(sum[s + 3], -1, 1), clamp(sum[s + 4], -1, 1), clamp(sum[s + 5], -1, 1)];
        turn[q * 3] = M[m + 1] * tz - M[m + 2] * ty;
        turn[q * 3 + 1] = M[m + 2] * tx - M[m] * tz;
        turn[q * 3 + 2] = M[m] * ty - M[m + 1] * tx;
      }
      if (!loose && q % SHARDS) continue;
      const w = loose ? 1 : 0.35;
      for (let k = 0; k < 3; k++) data[(ALL + q) * 4 + k] = sum[s + 3 + k] + this.wobble[q * 3 + k] * w;
    }
    for (let i = 0; i < N; i++) {
      const p = plate[i];
      if (!stage[p] || wax[i] < THIN) continue;
      const loose = stage[p] > 1;
      const q = slot(i);
      if (gone[q]) continue;
      const k = loose ? this.inShard[i] * 0.85 : this.inPlate[i] * 0.4;
      if (k <= 0) continue;
      const j = i * 3;
      const M = loose ? this.mid : this.midP;
      const m = (loose ? q : p) * 6;
      const s = q * 7;
      const x = rest[j] - M[m];
      const y = rest[j + 1] - M[m + 1];
      const z = rest[j + 2] - M[m + 2];
      const [a, b, c] = [turn[q * 3], turn[q * 3 + 1], turn[q * 3 + 2]];
      pos[j] += (rest[j] + sum[s] + b * z - c * y - pos[j]) * k;
      pos[j + 1] += (rest[j + 1] + sum[s + 1] + c * x - a * z - pos[j + 1]) * k;
      pos[j + 2] += (rest[j + 2] + sum[s + 2] + a * y - b * x - pos[j + 2]) * k;
    }
    this.table.needsUpdate = true;
  }

  // cut shard q out of the shell as a solid chunk and let it fall
  breakOff(q, boost) {
    const { sq } = this;
    const { wax, wa } = sq;
    const made = this.chunk(q);
    const own = this.own[q];
    let see = 0;
    for (let k = 0; k < own.length; k++) {
      const i = own[k];
      see += wa[i];
      if (k % 9 === 0 && this.inShard[i] < 0.3 && wax[i] > THIN && Math.random() < 0.25) this.crumbAt(i, boost);
      wax[i] = 0;
    }
    this.gone[q] = 1;
    this.data[q * 4 + 3] = 1;
    this.stressS[q] = 0;
    sq.waxDirty = true;
    this.sent();
    if (made) shell(made.g, made.at, made.turn, made.dir, boost, see / own.length < 0.6);
  }

  // the shard's triangles, trimmed to its edges, with a top, an underside and broken sides
  chunk(q) {
    const { sq } = this;
    const { wax, wc } = sq;
    const p = Math.floor(q / SHARDS);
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
    // stood on its own axes, with 'up' the way the shard faced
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
      const o = 0.004 - down * THICK;
      const x = c[0] + nx * o - at.x;
      const y = c[1] + ny * o - at.y;
      const z = c[2] + nz * o - at.z;
      P.push(M[0] * x + M[4] * y + M[8] * z, M[1] * x + M[5] * y + M[9] * z, M[2] * x + M[6] * y + M[10] * z);
      Nn.push(
        (M[0] * nx + M[4] * ny + M[8] * nz) * side,
        (M[1] * nx + M[5] * ny + M[9] * nz) * side,
        (M[2] * nx + M[6] * ny + M[10] * nz) * side,
      );
      for (let k = 6; k < 9; k++) Co.push((c[k] + (0.9 - c[k]) * pale) * 0.86);
    };
    const face = (a, b, c) => {
      put(a, 0, 1, 0);
      put(b, 0, 1, 0);
      put(c, 0, 1, 0);
      put(a, 1, -1, 0.05);
      put(c, 1, -1, 0.05);
      put(b, 1, -1, 0.05);
    };
    // a broken side is flat: all six corners face the way the two triangles do
    const wall = (a, b) => {
      const s = P.length;
      put(a, 0, 1, 0.16);
      put(a, 1, 1, 0.16);
      put(b, 0, 1, 0.16);
      put(b, 0, 1, 0.16);
      put(a, 1, 1, 0.16);
      put(b, 1, 1, 0.16);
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
      const deep = wax[i] < THIN && this.shard[i] === q ? -0.02 : Math.min(this.toPlateEdge(i, p), this.toShardEdge(i, q));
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

  // Everything off. Peeled by hand it goes in a quick ripple, a few shards a frame; when the toy bursts, all at once.
  shed(boost, atOnce) {
    const left = [];
    for (let q = 0; q < ALL; q++) if (this.pointsS[q] >= 4 && !this.gone[q]) left.push(q);
    // the ones in front are the ones you see fall
    const n = new T.Vector3();
    const z = left.map((q) => n.fromArray(this.mid, q * 6 + 3).transformDirection(this.sq.mesh.matrixWorld).z);
    const order = left.map((_, k) => k).sort((a, b) => z[b] - z[a]);
    this.peeling = { list: order.slice(0, atOnce ? 26 : 44).map((k) => left[k]), boost };
    if (atOnce) this.ripple(99);
  }
  ripple(n) {
    const { list, boost } = this.peeling;
    if (list.length && !this.uniforms.uAny.value) for (let p = 0; p < PLATES; p++) this.setStage(p, 2);
    for (const q of list.splice(0, n)) this.breakOff(q, boost);
    if (list.length) return;
    this.peeling = null;
    this.sq.wax.fill(0);
    this.clear();
    this.sq.waxDirty = true;
  }
}

export { WaxShell };
