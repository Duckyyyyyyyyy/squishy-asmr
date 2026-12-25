import * as T from '../lib/three.js';
import { C, clamp, rnd, tmpC } from '../lib/util.js';
import { Squishy } from './squishy.js';

/* ---------- water inside a clear toy ----------
   A real little wave tank. The surface is a grid of heights that push on their neighbours, so a touch sends a
   wave down the toy, it hits the far wall and comes back, and slowly settles. Fingers push the water away from
   where they press, letting go lets it rush back, and turning or tipping the toy makes it slosh.
   The block of water then bends with the toy: its points ride the same springs as the skin around it. */
const SEA_T = { value: 0 };
// The waves always move on by the same small time, whatever the screen does. If this step kept changing (one step
// in this picture, two in the next), it would pump up the shortest ripples until the water broke into spikes.
const WAVE_STEP = 1 / 240;
class Sea {
  constructor(sq) {
    this.sq = sq;
    const def = sq.def,
      S = def.sea,
      a = def.place(S.min),
      b = def.place(S.max);
    const X = (this.X = (b[0] - a[0]) / 2),
      Z = (this.Z = (b[2] - a[2]) / 2),
      cx = (this.cx = (a[0] + b[0]) / 2),
      cz = (this.cz = (a[2] + b[2]) / 2),
      y0 = a[1],
      L = (this.L = def.place([0, S.level, 0])[1]),
      R = S.r * def.sc;
    this.amp = Math.min(b[1] - L, (L - y0) * 0.8) * 0.92;
    // the tank: heights on a coarse grid
    const NX = (this.NX = 45),
      NZ = (this.NZ = 11);
    this.h = new Float32Array(NX * NZ);
    this.hv = new Float32Array(NX * NZ);
    this.gx = this.gz = this.kx = this.kz = 0;
    this.time = 0;
    this.owed = 0; // time the waves have not caught up with yet
    this.e = 0;
    this.surge = 0;
    this.way = 0;
    this.pd = 0;
    // the block of water you see: a fine surface, walls all round and a floor
    const nx = 76,
      nz = 20,
      P = [],
      K = [],
      I = [],
      n0 = [];
    const plan = (u, v) => {
      let x = u * X,
        z = v * Z;
      const p = Math.abs(x) - (X - R),
        q = Math.abs(z) - (Z - R);
      if (p > 0 && q > 0) {
        const s = p / R,
          t = q / R;
        x = Math.sign(x) * (X - R + R * s * Math.sqrt(1 - (t * t) / 2));
        z = Math.sign(z) * (Z - R + R * t * Math.sqrt(1 - (s * s) / 2));
      }
      return [x, z];
    };
    const add = (x, y, z, k, nx, ny, nz) => {
      P.push(cx + x, y, cz + z);
      K.push(k);
      n0.push(nx, ny, nz);
      return P.length / 3 - 1;
    }; // k: 0 surface, up to 1 at the floor
    const grid = (y, k, up) => {
      const o = P.length / 3;
      for (let j = 0; j <= nz; j++)
        for (let i = 0; i <= nx; i++) {
          const [x, z] = plan((i / nx) * 2 - 1, (j / nz) * 2 - 1),
            s = k ? 0.93 : 1;
          add(x * s, y, z * s, k, 0, up, 0);
        }
      for (let j = 0; j < nz; j++)
        for (let i = 0; i < nx; i++) {
          const a = o + j * (nx + 1) + i,
            b = a + 1,
            c = a + nx + 1,
            d = c + 1;
          up > 0 ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c);
        }
    };
    grid(L, 0, 1);
    this.top = (nx + 1) * (nz + 1);
    const ring = [];
    for (let i = 0; i < nx; i++) ring.push([(i / nx) * 2 - 1, 1]);
    for (let j = 0; j < nz; j++) ring.push([1, 1 - (j / nz) * 2]);
    for (let i = 0; i < nx; i++) ring.push([1 - (i / nx) * 2, -1]);
    for (let j = 0; j < nz; j++) ring.push([-1, (j / nz) * 2 - 1]);
    const M = ring.length,
      rows = [0, 0.035, 0.09, 0.18, 0.3, 0.45, 0.62, 0.8, 0.92, 1],
      o = P.length / 3,
      pts = ring.map(([u, v]) => plan(u, v));
    for (const t of rows)
      for (let q = 0; q < M; q++) {
        const [x, z] = pts[q],
          A = pts[(q + M - 1) % M],
          B = pts[(q + 1) % M];
        let ex = -(B[1] - A[1]),
          ez = B[0] - A[0];
        const l = Math.hypot(ex, ez) || 1;
        const s = t > 0.8 ? 1 - ((t - 0.8) / 0.2) * 0.07 : 1;
        add(x * s, L + (y0 - L) * t, z * s, t, ex / l, t > 0.8 ? -0.5 : 0, ez / l);
      }
    for (let t = 0; t < rows.length - 1; t++)
      for (let q = 0; q < M; q++) {
        const a = o + t * M + q,
          b = o + t * M + ((q + 1) % M),
          c = a + M,
          d = b + M;
        I.push(a, c, b, b, c, d);
      }
    grid(y0, 1, -1);
    const N = P.length / 3,
      g = (this.g = new T.BufferGeometry());
    this.N = N;
    this.K = Float32Array.from(K);
    this.base = Float32Array.from(P);
    g.setAttribute('position', new T.BufferAttribute(Float32Array.from(P), 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(n0), 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(N * 3), 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('aPos', new T.BufferAttribute(Float32Array.from(P), 3));
    g.setAttribute('aFoam', new T.BufferAttribute(new Float32Array(N), 1).setUsage(T.DynamicDrawUsage));
    g.setIndex(I);
    // outward directions, for the way the whole toy swells
    const rn = new Float32Array(N * 3);
    for (let i = 0; i < N * 3; i += 3) {
      const x = (P[i] - cx) / X,
        y = ((P[i + 1] - (L + y0) / 2) / (L - y0)) * 2,
        z = (P[i + 2] - cz) / Z,
        l = Math.hypot(x, y, z) || 1;
      rn[i] = x / l;
      rn[i + 1] = y / l;
      rn[i + 2] = z / l;
    }
    // same springs as the skin: this borrows the squishy's own step
    this.body = Object.assign(Object.create(Squishy.prototype), {
      def,
      N,
      g,
      rest: Float32Array.from(P),
      rn,
      n0: Float32Array.from(n0),
      d: new Float32Array(N * 3),
      v: new Float32Array(N * 3),
      m: new Float32Array(N * 3),
      mv: new Float32Array(N * 3),
      wax: new Float32Array(N),
      sq: 0,
      sqv: 0,
      axis: new T.Vector3(0, 1, 0),
      inflate: 0,
      kBoost: 0,
    });
    this.cols = ['foam', 'shallow', 'mid', 'deep'].map((k) => C(S[k]));
    const mat = new T.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.12,
      clearcoat: 0.8,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      envMapIntensity: 0.2,
    });
    mat.color.setScalar(0.8);
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = SEA_T;
      sh.vertexShader =
        'attribute vec3 aPos;attribute float aFoam;varying vec3 vP;varying float vF;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=aPos;vF=aFoam;');
      // sunlight nets drifting through the water, and foam that breaks up into lace
      sh.fragmentShader =
        'uniform float uT;varying vec3 vP;varying float vF;\nfloat net(vec2 p){vec2 q=p;float c=1.;for(int n=0;n<3;n++){float t=uT*(.55-.13*float(n));q=p+vec2(cos(t-q.x)+sin(t+q.y),sin(t-q.y)+cos(t+q.x));c+=1./length(vec2(p.x/(sin(q.x+t)/.012),p.y/(cos(q.y+t)/.012)));}c/=3.;return pow(clamp(abs(1.5-sqrt(c)),0.,1.),6.);}\n' +
        sh.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
     vec2 wp=(vP.xz+vec2(vP.y*.7,vP.y*.45))*9.+20.;float nt=net(wp);
     diffuseColor.rgb+=vec3(.35,.5,.5)*nt*.55;
     float lace=.5+.5*sin(vP.x*46.+sin(vP.z*39.+uT*1.3)*1.7)*sin(vP.z*43.+sin(vP.x*31.-uT)*1.9);
     float fo=smoothstep(.25,.75,vF*1.25-lace*.38);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98),fo);diffuseColor.a=mix(diffuseColor.a,1.,fo);`,
        );
    };
    const mesh = (this.mesh = new T.Mesh(g, mat));
    mesh.renderOrder = 1;
    mesh.frustumCulled = false;
    sq.mesh.renderOrder = 2;
    sq.group.add(mesh);
    // things that live in the water: each loose piece of the 'float' part rides the wave as one
    this.floats = [];
    const fp = def.parts.find((q) => q.name === 'float');
    if (fp) {
      const w = sq.g.userData.weld,
        ix = sq.g.index.array,
        key = new Map(),
        up = new Int32Array(sq.N);
      for (let i = fp.v0; i < fp.v1; i++) {
        const k = [0, 1, 2].map((c) => Math.round(sq.rest[i * 3 + c] * 2e4)).join();
        if (!key.has(k)) key.set(k, i);
        up[i] = key.get(k);
      }
      const f = (i) => {
        while (up[i] !== i) i = up[i] = up[up[i]];
        return i;
      };
      for (let t = fp.i0; t < fp.i0 + fp.n; t += 3) {
        const a = f(ix[t]);
        up[f(ix[t + 1])] = a;
        up[f(ix[t + 2])] = a;
      }
      const by = new Map();
      for (let i = fp.v0; i < fp.v1; i++) {
        const k = f(i);
        if (!by.has(k)) by.set(k, []);
        by.get(k).push(i);
      }
      // pieces that touch (an eye on a fish) move together
      let G = [...by.values()].map((ids) => {
        const lo = [9, 9, 9],
          hi = [-9, -9, -9];
        for (const i of ids)
          for (let c = 0; c < 3; c++) {
            const v = sq.rest[i * 3 + c];
            lo[c] = Math.min(lo[c], v);
            hi[c] = Math.max(hi[c], v);
          }
        return { ids, lo, hi };
      });
      for (let again = true; again;) {
        again = false;
        for (let i = 0; i < G.length && !again; i++)
          for (let k = i + 1; k < G.length; k++) {
            const A = G[i],
              B = G[k];
            if ([0, 1, 2].every((c) => A.lo[c] < B.hi[c] + 0.002 && B.lo[c] < A.hi[c] + 0.002)) {
              A.ids.push(...B.ids);
              for (let c = 0; c < 3; c++) {
                A.lo[c] = Math.min(A.lo[c], B.lo[c]);
                A.hi[c] = Math.max(A.hi[c], B.hi[c]);
              }
              G.splice(k, 1);
              again = true;
              break;
            }
          }
      }
      for (const q of G) {
        const c = q.lo.map((v, k) => (v + q.hi[k]) / 2),
          ids = Int32Array.from(q.ids),
          r0 = new Float32Array(ids.length * 3),
          nn = new Float32Array(ids.length * 3);
        ids.forEach((i, k) => {
          for (let u = 0; u < 3; u++) {
            r0[k * 3 + u] = sq.rest[i * 3 + u] - c[u];
            nn[k * 3 + u] = sq.n0[i * 3 + u];
          }
        });
        this.floats.push({
          ids,
          r0,
          nn,
          c,
          half: (q.hi[0] - q.lo[0]) / 2,
          x: 0,
          vx: 0,
          a: 0,
          ph: rnd(0, 6.3),
          deep: clamp((L - c[1]) / (L - y0), 0, 1),
        });
      }
    }
    this.shape();
    this.refresh();
  }
  reset() {
    this.way = 0;
    this.surge = 0;
    this.owed = 0;
    this.h.fill(0);
    this.hv.fill(0);
    this.kx = this.kz = 0;
    const b = this.body;
    b.d.fill(0);
    b.v.fill(0);
    b.m.fill(0);
    b.mv.fill(0);
    b.sq = b.sqv = 0;
    this.shape();
  }
  // how the hand moves the whole toy: tipping it, and spinning it
  carry(yawV, pitch, dt) {
    this.tz = clamp(Math.tan(clamp(pitch, -1.2, 1.2)) * 0.8, -0.5, 0.6);
    this.tx = clamp(yawV * 2.6, -0.3, 0.3);
  }
  step(dt, P) {
    const { NX, NZ, h, hv, X, Z } = this,
      b = this.body,
      sq = this.sq;
    this.time += dt;
    // fingers: the water runs away from the pressed side, and comes back when you let go
    let kx = 0,
      kz = 0,
      dep = 0;
    const push = [];
    for (const p of P) {
      const l = Math.hypot(p.tx, p.ty, p.tz),
        x = (p.ax - this.cx) / X,
        z = (p.az - this.cz) / Z;
      dep += l;
      const st = p.mode === 'stretch';
      kx += st ? clamp(p.tx * 0.55, -0.4, 0.4) : -x * l * 1.5;
      kz += st ? 0 : clamp(p.dir.z, -1, 1) * -l * 0.9;
      const rate = clamp((l - (p.sl || 0)) / dt, -3, 3);
      p.sl = l;
      push.push([x * X, z * Z, rate * (st ? 0.5 : 1)]);
    }
    const sd = (dep - this.pd) / dt;
    this.pd = dep;
    const ease = 1 - Math.exp(-dt * 14);
    this.kx += (kx - this.kx) * ease;
    this.kz += (kz - this.kz) * ease;
    this.gx += ((this.tx || 0) + this.kx - this.gx) * (1 - Math.exp(-dt * 9));
    this.gz += ((this.tz || 0) + this.kz - this.gz) * (1 - Math.exp(-dt * 9));
    // the waves
    const dx = (2 * X) / (NX - 1),
      dz = (2 * Z) / (NZ - 1),
      c2 = 2.3 * 2.3,
      t = WAVE_STEP,
      damp = Math.exp(-t * 0.85),
      gx = this.gx,
      gz = this.gz;
    for (const [x, z, ra] of push)
      for (let j = 0; j < NZ; j++)
        for (let i = 0; i < NX; i++) {
          const a = i * dx - X - x,
            c = j * dz - Z - z;
          hv[j * NX + i] -= ra * dt * 7 * Math.exp(-(a * a + c * c) * 11);
        }
    if (!P.length && sd < -0.3) {
      const r = clamp(-sd * 0.02, 0, 0.05);
      for (let i = 0; i < NX; i++) {
        const a = Math.sin(i * 0.42 + this.time * 3) * r;
        for (let j = 0; j < NZ; j++) hv[j * NX + i] += a;
      }
    }
    this.owed += dt;
    for (; this.owed >= t; this.owed -= t) {
      for (let j = 0; j < NZ; j++)
        for (let i = 0; i < NX; i++) {
          const k = j * NX + i,
            q = h[k];
          // a wall with a lean pushes the water up it: that is what makes it rush to one end
          const w = i ? h[k - 1] : q - gx * dx * 2,
            e = i < NX - 1 ? h[k + 1] : q + gx * dx * 2,
            o = j ? h[k - NX] : q - gz * dz * 2,
            u = j < NZ - 1 ? h[k + NX] : q + gz * dz * 2;
          hv[k] += t * c2 * ((w + e - 2 * q) / (dx * dx) + (o + u - 2 * q) / (dz * dz));
        }
      let m = 0;
      for (let k = 0; k < h.length; k++) {
        hv[k] *= damp;
        h[k] += hv[k] * t;
        m += h[k];
      }
      m /= h.length;
      for (let k = 0; k < h.length; k++) h[k] -= m;
    }
    let e = 0;
    for (let k = 0; k < h.length; k++) e += Math.abs(hv[k]);
    e /= h.length;
    this.e += (Math.min(1, e * 2.2) - this.e) * (1 - Math.exp(-dt * (e * 2.2 > this.e ? 10 : 1.1)));
    // the moment the water sets off for the other end, and how high it stands: that is when a wave is heard
    {
      let a = 0,
        c = 0;
      for (let j = 0; j < NZ; j++)
        for (let i = 0; i < 6; i++) {
          a += hv[j * NX + NX - 1 - i] - hv[j * NX + i];
          c += Math.abs(h[j * NX + NX - 1 - i]) + Math.abs(h[j * NX + i]);
        }
      a /= NZ * 6;
      c /= NZ * 12;
      if (Math.abs(a) > 0.12 && Math.sign(a) !== this.way) {
        this.way = Math.sign(a);
        this.surge = Math.max(this.surge, clamp((c / this.amp) * 0.95, 0.03, 1));
      }
    }
    this.shape(dt);
    b.kBoost = sq.kBoost;
    b.inflate = sq.inflate * 0.8;
    b.step(dt, P, { motion: 0, comp: 0 });
  }
  // height and slope of the surface at a place, with a few small ripples on top; kept inside the toy by a soft limit
  at(x, z) {
    const { NX, NZ, h, X, Z, amp } = this,
      t = this.time,
      u = clamp(((x / X + 1) / 2) * (NX - 1), 0, NX - 1.001),
      v = clamp(((z / Z + 1) / 2) * (NZ - 1), 0, NZ - 1.001),
      i = u | 0,
      j = v | 0;
    let a = u - i,
      b = v - j;
    const k = j * NX + i,
      h0 = h[k],
      h1 = h[k + 1],
      h2 = h[k + NX],
      h3 = h[k + NX + 1];
    a = a * a * (3 - 2 * a);
    b = b * b * (3 - 2 * b);
    const r = 0.007 + 0.02 * this.e,
      s1 = x * 8.5 - t * 2.6 + z * 3,
      s2 = x * -13 + t * 3.4 + z * 5;
    const y = (h0 * (1 - a) + h1 * a) * (1 - b) + (h2 * (1 - a) + h3 * a) * b + r * Math.sin(s1) + r * 0.5 * Math.sin(s2);
    return amp * Math.tanh((y + y * Math.abs(y) * 0.9) / amp);
  }
  shape(dt = 0) {
    const { base, K, N, top, cx, cz } = this,
      b = this.body,
      R = b.rest,
      n0 = b.n0,
      E = 0.02,
      foam = this.g.attributes.aFoam.array,
      col = this.g.attributes.color.array,
      [F, A, B, D] = this.cols,
      e = this.e;
    for (let i = 0; i < N; i++) {
      const i3 = i * 3,
        k = K[i];
      if (k >= 1) continue;
      const x = base[i3] - cx,
        z = base[i3 + 2] - cz,
        y = this.at(x, z);
      R[i3 + 1] = base[i3 + 1] + y * (1 - k);
      if (i < top) {
        const sx = (this.at(x + E, z) - this.at(x - E, z)) / (2 * E),
          sz = (this.at(x, z + E) - this.at(x, z - E)) / (2 * E),
          l = 1 / Math.sqrt(1 + sx * sx + sz * sz);
        n0[i3] = -sx * l;
        n0[i3 + 1] = l;
        n0[i3 + 2] = -sz * l;
        const edge = Math.max(Math.abs(x) / this.X, Math.abs(z) / this.Z);
        foam[i] = clamp(
          0.12 + Math.max(0, y) * 7 * (0.35 + e) + Math.max(0, edge - 0.86) * 3.2 + e * Math.hypot(sx, sz) * 0.7,
          0,
          1,
        );
      } else foam[i] = k < 0.05 ? 0.8 : Math.max(0, 1 - k * 9) * (0.3 + 0.6 * e);
    }
    if (!this.painted) {
      this.painted = 1;
      for (let i = 0; i < N; i++) {
        const k = K[i],
          c = tmpC;
        if (i < top) c.copy(A);
        else if (k < 0.4) c.copy(A).lerp(B, k / 0.4);
        else c.copy(B).lerp(D, (k - 0.4) / 0.6);
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
      }
    }
    // floaters bob, lean with the slope and are carried along by the surge
    const sq = this.sq;
    for (const f of this.floats) {
      if (f.deep > 0.8) continue;
      const x = f.c[0] - cx,
        z = f.c[2] - cz,
        w = 1 - f.deep * 0.75,
        room = Math.max(0.01, this.X * 0.94 - f.half - Math.abs(x));
      const y = this.at(x + f.x, z),
        sl = (this.at(x + f.x + 0.06, z) - this.at(x + f.x - 0.06, z)) / 0.12;
      if (dt) {
        f.vx += (-sl * 5 * w - f.x * 2.2 - f.vx * 1.6) * dt;
        f.x = clamp(f.x + f.vx * dt, -Math.min(room, 0.35), Math.min(room, 0.35));
        f.a += (Math.atan(sl) * w - f.a) * (1 - Math.exp(-dt * 7));
      }
      const an = f.a + Math.sin(this.time * 1.4 + f.ph) * 0.05,
        ca = Math.cos(an),
        sa = Math.sin(an),
        bob = y * w + Math.sin(this.time * 1.1 + f.ph) * 0.008;
      for (let k = 0; k < f.ids.length; k++) {
        const i3 = f.ids[k] * 3,
          k3 = k * 3,
          a = f.r0[k3],
          c = f.r0[k3 + 1];
        sq.rest[i3] = f.c[0] + f.x + a * ca - c * sa;
        sq.rest[i3 + 1] = f.c[1] + bob + a * sa + c * ca;
        const p = f.nn[k3],
          q = f.nn[k3 + 1];
        sq.n0[i3] = p * ca - q * sa;
        sq.n0[i3 + 1] = p * sa + q * ca;
      }
    }
  }
  refresh() {
    SEA_T.value = this.time;
    const g = this.g;
    this.body.tilt();
    for (const k of ['position', 'normal', 'aFoam']) g.attributes[k].needsUpdate = true;
    if (!this.sent) {
      this.sent = 1;
      g.attributes.color.needsUpdate = true;
    }
    const o = 1 - clamp((this.sq.waxAvg || 0) * 3, 0, 1);
    this.mesh.visible = o > 0.02;
  }
}

export { Sea };
