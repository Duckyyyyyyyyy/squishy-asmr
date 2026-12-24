import * as T from '../lib/three.js';
import { clamp, hash } from '../lib/util.js';
import { Sea } from './sea.js';
import { CRACK_GLSL } from '../render/cracks.js';
import { UP } from '../render/deco.js';
import { furShells } from '../render/fur.js';
import { clearMat, swimMat } from '../render/materials.js';
import { shell } from '../render/particles.js';
import { giveStudioLight } from '../render/scene.js';
import { bodyNormals, weldNormals } from '../shapes/normals.js';

class Squishy {
  // set by some toys while they are being made
  /** @type {any[]} */ furTargets;
  /** @type {any[]} */ earFur;
  // the breeze over the tulips
  wind = 0;
  time = 0;

  /** @param {Toy} def */
  constructor(def) {
    this.def = def;
    const g = (this.g = def.shape());
    g.computeVertexNormals();
    const extra = def.post ? def.post(g) : {};
    g.computeVertexNormals();
    if (g.userData.weld) weldNormals(g);
    g.computeBoundingSphere();
    const N = (this.N = g.attributes.position.count);
    this.rest = Float32Array.from(g.attributes.position.array);
    this.rn = Float32Array.from(def.swell || g.attributes.normal.array);
    if (def.smoothSwell) this.rn = bodyNormals(this.rest, this.rn);
    this.d = new Float32Array(N * 3);
    this.v = new Float32Array(N * 3);
    // models from a file: how far each point's facing has tilted, on the same springs as the dent itself (see tilt below)
    if (def.smoothSwell) {
      this.n0 = Float32Array.from(g.attributes.normal.array);
      this.m = new Float32Array(N * 3);
      this.mv = new Float32Array(N * 3);
    }
    this.wax = new Float32Array(N);
    this.wc = new Float32Array(N * 3);
    this.wa = new Float32Array(N);
    this.dipped = new Uint8Array(N);
    this.base = new Float32Array(N * 3);
    const p = new T.Vector3(),
      n = new T.Vector3(),
      c = new T.Color(),
      gr = def.grain ?? 0.035;
    for (let i = 0; i < N; i++) {
      p.fromArray(this.rest, i * 3);
      n.fromArray(this.rn, i * 3);
      c.set(def.color(p, n, i, extra)).convertSRGBToLinear();
      const j = 1 + (hash(p.x * 9, p.y * 9, p.z * 9) - 0.5) * gr;
      this.base[i * 3] = c.r * j;
      this.base[i * 3 + 1] = c.g * j;
      this.base[i * 3 + 2] = c.b * j;
    }
    for (const k of ['position', 'normal']) /** @type {T.BufferAttribute} */ (g.attributes[k]).setUsage(T.DynamicDrawUsage);
    g.setAttribute('color', new T.BufferAttribute(Float32Array.from(this.base), 3));
    g.setAttribute('aWax', new T.BufferAttribute(new Float32Array(N), 1));
    if (def.face) {
      const U = def.face.uv(),
        uv = new Float32Array(N * 2),
        fw = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        p.fromArray(this.rest, i * 3);
        n.fromArray(this.rn, i * 3);
        const x = -p.z,
          y = p.y;
        uv[i * 2] = x * U[0][0] + y * U[1][0] + U[2][0];
        uv[i * 2 + 1] = x * U[0][1] + y * U[1][1] + U[2][1];
        fw[i] = def.face.w(p, n);
      }
      g.setAttribute('aFUV', new T.BufferAttribute(uv, 2));
      g.setAttribute('aFW', new T.BufferAttribute(fw, 1));
      let tx = null;
      try {
        tx = new T.TextureLoader().load(def.face.src());
        tx.colorSpace = T.SRGBColorSpace;
        tx.anisotropy = 4;
      } catch (e) {}
      this.faceTex = tx;
    }
    const mat = (this.mat = new T.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: def.rough,
      clearcoat: Math.max(0.02, def.cc),
      clearcoatRoughness: 0.3,
    }));
    this.cu = {
      uSB: { value: [] },
      uSS: { value: [] },
      uPS: { value: new Array(56).fill(-9) },
      uStage: { value: new Array(8).fill(0) },
      uAny: { value: 0 },
      uBreeze: { value: new T.Vector3(0, 0, def.field ?? 0) }, // how windy, the time, and how high the ground is
    };
    g.setAttribute('aRest', new T.BufferAttribute(Float32Array.from(this.rest), 3));
    if (def.face && this.faceTex) this.cu.uFace = { value: this.faceTex };
    const face = !!this.cu.uFace;
    const coat = !!def.swell;
    mat.customProgramCacheKey = () =>
      (coat ? 'sq-coat' : face ? 'sq-face' : def.wet ? 'sq-wet' : 'sq') + (def.field === undefined ? '' : '-field');
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.cu);
      sh.vertexShader =
        'attribute vec3 aRest;\nvarying vec3 vRest;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=aRest;');
      sh.fragmentShader =
        CRACK_GLSL +
        sh.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nfloat crk=crackLine();diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),diffuseColorHalo*.45);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.5,crk*.9);',
        );
      sh.vertexShader =
        'attribute float aWax;\nvarying float vWax;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWax=aWax;');
      // flowers lean in the breeze: the higher above the ground, the more, in a wave that runs across the field
      if (def.field !== undefined)
        sh.vertexShader =
          'uniform vec3 uBreeze;\n' +
          sh.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            float up=max(0.,aRest.y-uBreeze.z),ph=aRest.x*3.1+aRest.z*4.3;
            transformed.x+=up*(sin(uBreeze.y*2.1+ph)*(.05+uBreeze.x*.3)+uBreeze.x*.28);
            transformed.z+=up*cos(uBreeze.y*1.7+ph*1.3)*(.035+uBreeze.x*.18);`,
          );
      if (face) {
        sh.vertexShader =
          'attribute vec2 aFUV;\nattribute float aFW;\nvarying vec2 vFUV;\nvarying float vFW;\n' +
          sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFUV=aFUV;vFW=aFW;');
        sh.fragmentShader =
          'uniform sampler2D uFace;\nvarying vec2 vFUV;\nvarying float vFW;\n' +
          sh.fragmentShader.replace(
            '#include <color_fragment>',
            '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uFace,vFUV).rgb,vFW*(1.0-clamp(vWax,0.0,1.0)));',
          );
      }
      sh.fragmentShader =
        'varying float vWax;\n' +
        sh.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,0.1,clamp(vWax,0.0,1.0)),.55,crk);',
        );
      // juicy toys: wax covers the picture instead of tinting it
      if (def.wet)
        sh.fragmentShader = sh.fragmentShader.replace(
          '#include <color_fragment>',
          'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),clamp(vWax*1.4,0.,.72));\n#include <color_fragment>',
        );
      // dark coat: wax covers the picture instead of tinting it, and the red channel of the gloss picture dims the sheen on fur
      if (coat)
        sh.fragmentShader = sh.fragmentShader
          .replace(
            '#include <color_fragment>',
            'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),clamp(vWax*1.4,0.,.94));\n#include <color_fragment>',
          )
          .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-clamp(vWax,0.,1.);')
          .replace(
            '#include <lights_physical_fragment>',
            '#include <lights_physical_fragment>\n{float dim=mix(texture2D(roughnessMap,vRoughnessMapUv).r,1.,clamp(vWax,0.,1.));material.specularColor*=dim;material.specularColorBlended*=dim;}',
          );
    };
    if (def.map) {
      mat.map = def.map;
    }
    if (def.coatN) ((mat.normalMap = def.coatN), mat.normalScale.set(1, -1));
    if (def.coatR) {
      mat.roughnessMap = mat.metalnessMap = def.coatR;
      mat.roughness = mat.metalness = 1;
    }
    if (def.nmap) {
      mat.normalMap = def.nmap;
      mat.normalScale.set(1, -1);
    }
    if (def.orm) {
      mat.roughnessMap = mat.metalnessMap = def.orm;
      mat.roughness = mat.metalness = 1;
      mat.envMapIntensity = 0.55;
      mat.color.setScalar(0.72);
    }
    if (def.wet && def.orm) {
      // juicy toys: the red channel of the gloss picture says where a wet film lies, and it follows the fine relief
      mat.clearcoat = 1;
      mat.clearcoatMap = def.orm;
      mat.clearcoatRoughness = 0.1;
      mat.clearcoatNormalMap = def.nmap;
      mat.clearcoatNormalScale.set(1, -1);
      mat.envMapIntensity = 0.34;
      mat.color.setScalar(0.78);
    }
    if (def.painted) {
      mat.envMapIntensity = 0.45;
      mat.color.setScalar(0.62);
    }
    if (def.side2) mat.side = T.DoubleSide;
    if (def.opacity) {
      mat.transparent = true;
      mat.opacity = def.opacity;
      mat.depthWrite = false;
    }
    this.mesh = new T.Mesh(g, def.parts ? [mat, clearMat(mat, def), swimMat(mat, def)] : mat);
    this.group = new T.Group();
    this.group.add(this.mesh);
    this.decor = [];
    if (def.decor) def.decor(this);
    if (def.fur) {
      const fw = new Float32Array(N),
        pp = new T.Vector3(),
        nn = new T.Vector3();
      for (let i = 0; i < N; i++) {
        pp.fromArray(this.rest, i * 3);
        nn.fromArray(this.rn, i * 3);
        fw[i] = def.coatW ? def.coatW[i] : def.fur.w(pp, nn);
      }
      g.setAttribute('aFur', new T.BufferAttribute(fw, 1));
      this.shells = furShells(g, def.fur, this.group, 1, this.faceTex, def.coatW && def.map);
      for (const m of this.furTargets || [])
        this.shells.push(...furShells(m.geometry, { ...def.fur, len: def.fur.len * 0.85 }, m));
      for (const m of this.earFur || [])
        this.shells.push(...furShells(m.geometry, { ...def.fur, n: Math.round(def.fur.n * 0.6), len: def.fur.len * 0.45 }, m));
    }
    this.sq = 0;
    this.sqv = 0;
    this.axis = new T.Vector3(0, 1, 0);
    this.inflate = 0;
    this.kBoost = 0;
    if (def.sea && def.parts) this.sea = new Sea(this);
    this.awake = true;
    this.waxDirty = false;
    this.cracks = [];
    giveStudioLight(this.group);
    this.makePlates(8, 7);
    this.updateDecor();
  }
  reset() {
    if (this.sea) this.sea.reset();
    this.d.fill(0);
    this.v.fill(0);
    if (this.m) {
      this.m.fill(0);
      this.mv.fill(0);
    }
    this.wax.fill(0);
    if (this.stage) this.resetPlates();
    this.sq = this.sqv = 0;
    this.inflate = 0;
    this.waxDirty = true;
    this.awake = true;
  }
  step(dt, P, out) {
    const { N, rest, rn, d, v, wax } = this,
      def = this.def;
    let bulge = 0,
      sqT = 0;
    const ax = new T.Vector3();
    for (const p of P) {
      // a toy with 'taffy' is pulled as a whole, as real ones are: it gets longer along the pull and thinner across it
      if (p.mode === 'stretch') {
        const l = Math.hypot(p.tx, p.ty, p.tz);
        if (def.taffy && l > 1e-4) {
          const e = ax.set(p.tx / l, p.ty / l, p.tz / l);
          if (e.dot(this.axis) < 0) e.negate();
          sqT -= Math.min(0.42, l * def.taffy * (0.3 + 0.7 * Math.abs(e.x)));
        }
        continue;
      }
      bulge += p.depth * p.r * p.r * (p.mode === 'poke' ? 0.35 : 0.5);
      ax.add(p.dir);
      sqT += p.depth * (p.mode === 'squeeze' ? 0.55 : 0.12);
    }
    if (P.length > 1 && ax.length() < 0.7 && P[0].mode !== 'stretch') {
      ax.set(P[0].ax - P[1].ax, P[0].ay - P[1].ay, P[0].az - P[1].az);
      sqT *= 1.7;
    }
    if (ax.lengthSq() > 1e-5) this.axis.lerp(ax.normalize(), 0.25).normalize();
    sqT = Math.min(sqT, 0.34);
    const ks = P.length ? 60 : Math.max(def.k * 1.2, this.kBoost),
      cs = P.length ? 14 : Math.max(def.c, this.kBoost ? 12 : 0);
    this.sqv += ((sqT - this.sq) * ks - this.sqv * cs) * dt;
    this.sq += this.sqv * dt;
    const k0 = Math.max(def.k, this.kBoost),
      c0 = Math.max(def.c, this.kBoost ? 14 : 0),
      kp = 420,
      cp = 30,
      infl = this.inflate;
    const pos = this.g.attributes.position.array,
      A = this.axis,
      s = this.sq,
      axx = A.x,
      axy = A.y,
      axz = A.z;
    const thr = 0.034;
    let motion = 0,
      comp = 0;
    const { m, mv, n0 } = this;
    for (let i = 0; i < N; i++) {
      const i3 = i * 3,
        rx = rest[i3],
        ry = rest[i3 + 1],
        rz = rest[i3 + 2];
      let tx = 0,
        ty = 0,
        tz = 0,
        w = 0,
        gx = 0,
        gy = 0,
        gz = 0;
      for (const p of P) {
        const dx = rx - p.ax,
          dy = ry - p.ay,
          dz = rz - p.az,
          q = 1 - (dx * dx + dy * dy + dz * dz) * p.ir2;
        if (q > 0) {
          const ww = q * q;
          if (ww > w) w = ww;
          tx += p.tx * ww;
          ty += p.ty * ww;
          tz += p.tz * ww;
          // tilt: the slope of the dent at this point turns the way it faces. It comes from the dent's own smooth
          // curve, not from the triangles, so a press leaves a clean hollow with no creases, as in real foam.
          if (m) {
            const s = -4 * q * p.ir2,
              sx = dx * s,
              sy = dy * s,
              sz = dz * s,
              f =
                (p.tx * n0[i3] + p.ty * n0[i3 + 1] + p.tz * n0[i3 + 2] - bulge) /
                Math.max(0.4, 1 + sx * p.tx + sy * p.ty + sz * p.tz);
            gx -= sx * f;
            gy -= sy * f;
            gz -= sz * f;
          }
        }
      }
      const nx = rn[i3],
        ny = rn[i3 + 1],
        nz = rn[i3 + 2],
        o = bulge * (1 - w) + infl;
      tx += nx * o;
      ty += ny * o;
      tz += nz * o;
      const kk = k0 + (kp - k0) * w,
        cc = c0 + (cp - c0) * w;
      let vx = v[i3] + ((tx - d[i3]) * kk - v[i3] * cc) * dt,
        vy = v[i3 + 1] + ((ty - d[i3 + 1]) * kk - v[i3 + 1] * cc) * dt,
        vz = v[i3 + 2] + ((tz - d[i3 + 2]) * kk - v[i3 + 2] * cc) * dt;
      v[i3] = vx;
      v[i3 + 1] = vy;
      v[i3 + 2] = vz;
      if (m) {
        m[i3] += (mv[i3] += ((gx - m[i3]) * kk - mv[i3] * cc) * dt) * dt;
        m[i3 + 1] += (mv[i3 + 1] += ((gy - m[i3 + 1]) * kk - mv[i3 + 1] * cc) * dt) * dt;
        m[i3 + 2] += (mv[i3 + 2] += ((gz - m[i3 + 2]) * kk - mv[i3 + 2] * cc) * dt) * dt;
      }
      const ex = (d[i3] += vx * dt),
        ey = (d[i3 + 1] += vy * dt),
        ez = (d[i3 + 2] += vz * dt);
      motion += Math.abs(vx) + Math.abs(vy) + Math.abs(vz);
      comp -= vx * nx + vy * ny + vz * nz;
      if (wax[i] > 0.04) {
        const t = thr + 0.012 * Math.min(wax[i], 3);
        const m2 = ex * ex + ey * ey + ez * ez;
        if ((w > 0.02 && m2 > t * t) || m2 > t * t * 12) {
          this.pst[this.pb[i]] += 1;
          this.qst[this.ps[i]] += 1;
        }
      }
      let x = rx + ex,
        y = ry + ey,
        z = rz + ez;
      if (s > 1e-5 || s < -1e-5) {
        const a = x * axx + y * axy + z * axz,
          px = x - axx * a,
          py = y - axy * a,
          pz = z - axz * a,
          f = s * 0.5;
        x += -axx * a * s + px * f;
        y += -axy * a * s + py * f;
        z += -axz * a * s + pz * f;
      }
      pos[i3] = x;
      pos[i3 + 1] = y;
      pos[i3 + 2] = z;
    }
    out.motion += (motion / N) * dt;
    out.comp += (comp / N) * dt;
    if (this.sea) this.sea.step(dt, P);
    return motion / N;
  }
  // the facing of every point after the tilt and the whole-body squash
  tilt() {
    const { N, n0, m } = this,
      o = this.g.attributes.normal.array,
      A = this.axis,
      s = clamp(this.sq, -0.5, 0.6),
      along = 1 / (1 - s),
      side = 1 / (1 + s * 0.5);
    for (let i = 0; i < N * 3; i += 3) {
      let x = n0[i] + m[i],
        y = n0[i + 1] + m[i + 1],
        z = n0[i + 2] + m[i + 2];
      const a = (x * A.x + y * A.y + z * A.z) * (along - side);
      x = x * side + A.x * a;
      y = y * side + A.y * a;
      z = z * side + A.z * a;
      const l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
      o[i] = x * l;
      o[i + 1] = y * l;
      o[i + 2] = z * l;
    }
  }
  refresh() {
    const g = this.g;
    g.attributes.position.needsUpdate = true;
    if (this.m) this.tilt();
    else {
      g.computeVertexNormals();
      if (g.userData.weld) weldNormals(g);
    }
    g.attributes.normal.needsUpdate = true;
    if (this.sea) this.sea.refresh();
    this.updateDecor();
  }
  // The wax shell breaks the way real wax does, in stages. The surface is split into 8 big plates,
  // and each plate into about 7 small pieces. Squeezing first cracks the shell into big plates that
  // stay stuck on (dark lines along their edges and a crunch). More squeezing cracks a plate into its
  // small pieces, still attached (fainter lines, another crunch). Only after that do the small
  // pieces start to come off, a few at a time, as curved shell bits that fall to the floor.
  makePlates(K1, K2) {
    const { N, rest } = this;
    const seedIds = [];
    const fps = (ids, K, out) => {
      if (!ids.length) return 0;
      const dist = new Float32Array(ids.length).fill(1e9),
        lab = new Uint16Array(ids.length);
      let s = 0,
        k = 0;
      for (; k < K && k < ids.length; k++) {
        const j = ids[s] * 3;
        seedIds.push(ids[s]);
        let far = 0;
        for (let q = 0; q < ids.length; q++) {
          const i = ids[q] * 3,
            d = (rest[i] - rest[j]) ** 2 + (rest[i + 1] - rest[j + 1]) ** 2 + (rest[i + 2] - rest[j + 2]) ** 2;
          if (d < dist[q]) {
            dist[q] = d;
            lab[q] = k;
          }
          if (dist[q] > dist[far]) far = q;
        }
        s = far;
      }
      for (let q = 0; q < ids.length; q++) out[ids[q]] = lab[q];
      return k;
    };
    const all = Array.from({ length: N }, (_, i) => i),
      pb = (this.pb = new Uint8Array(N));
    fps(all, K1, pb);
    const bigSeeds = seedIds.splice(0);
    const ps = (this.ps = new Uint16Array(N)),
      loc = new Uint16Array(N);
    let off = 0;
    this.par = [];
    for (let p = 0; p < K1; p++) {
      const ids = all.filter((i) => pb[i] === p),
        n = fps(ids, K2, loc);
      for (const i of ids) ps[i] = off + loc[i];
      for (let q = 0; q < n; q++) this.par.push(p);
      off += n;
    }
    const KS = (this.KS = off),
      idx = this.g.index.array,
      tri = Array.from({ length: KS }, () => []),
      eb = (this.eb = new Uint8Array(N)),
      es = (this.es = new Uint8Array(N));
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t],
        b = idx[t + 1],
        c = idx[t + 2];
      if (ps[a] === ps[b] && ps[b] === ps[c]) tri[ps[a]].push(a, b, c);
      else if (pb[a] === pb[b] && pb[b] === pb[c]) es[a] = es[b] = es[c] = 1;
      else eb[a] = eb[b] = eb[c] = 1;
    }
    // seed points for the crack lines the shader draws (the same cells the plates use)
    const U = this.cu,
      V = (i) => new T.Vector3(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]);
    for (let k = 0; k < 8; k++) U.uSB.value[k] = k < bigSeeds.length ? V(bigSeeds[k]) : new T.Vector3(99, 99, 99);
    for (let k = 0; k < 56; k++) {
      U.uSS.value[k] = k < seedIds.length ? V(seedIds[k]) : new T.Vector3(99, 99, 99);
      U.uPS.value[k] = k < this.par.length ? this.par[k] : -9;
    }
    this.ptri = tri;
    this.K = K1;
    this.pst = new Float32Array(K1);
    this.stage = new Uint8Array(K1);
    this.st2 = new Float32Array(K1);
    this.lastFall = new Float32Array(K1);
    this.qst = new Float32Array(KS);
    this.pw = new Uint16Array(K1);
    this.qw = new Uint16Array(KS);
    this.clock = 0;
    this.press = 0;
    this.wasP = false;
    this.stP = new Int32Array(K1).fill(-1);
    this.nFall = new Uint8Array(K1);
  }
  resetPlates() {
    this.pst.fill(0);
    this.stage.fill(0);
    this.cu.uStage.value.fill(0);
    this.cu.uAny.value = 0;
    this.qst.fill(0);
    this.lastFall.fill(0);
    this.stP.fill(-1);
  }
  // called once a frame with this frame's stress. Each new squeeze moves a stressed plate on by one
  // stage: the first cracks it, the next splits it into small pieces, and from then on each squeeze
  // drops a few of the small pieces under your finger.
  plates(dt, pressing, ev) {
    this.clock += dt;
    if (pressing && !this.wasP) {
      this.press++;
      this.nFall.fill(0);
    }
    this.wasP = pressing;
    for (let p = 0; p < this.K; p++) {
      if (this.pw[p] < 8) {
        this.stage[p] = 0;
        this.cu.uStage.value[p] = 0;
        this.pst[p] = 0;
        continue;
      }
      if (pressing && this.pst[p] > this.pw[p] * 0.03 && this.stP[p] !== this.press && this.stage[p] < 2) {
        this.stage[p]++;
        this.cu.uStage.value[p] = this.stage[p];
        this.stP[p] = this.press;
        this.st2[p] = this.clock;
        this.waxDirty = true;
        ev.push(['crack', p]);
      }
      this.pst[p] = 0;
    }
    this.cu.uAny.value = Math.max(...this.stage);
    for (let q = 0; q < this.KS; q++) {
      const p = this.par[q],
        hit = this.qst[q] > this.qw[q] * 0.06;
      this.qst[q] = 0;
      if (!pressing || !hit || this.stage[p] < 2 || this.stP[p] === this.press || this.qw[q] < 4) continue;
      if (this.clock - this.lastFall[p] < 0.2 || this.nFall[p] >= 2 || Math.random() > 0.12) continue;
      this.lastFall[p] = this.clock;
      this.nFall[p]++;
      this.breakPiece(q, 1);
      ev.push(['fall', q]);
    }
  }
  breakPiece(q, boost = 1) {
    const { wax, wc } = this,
      pos = this.g.attributes.position.array,
      nor = this.g.attributes.normal.array,
      mw = this.mesh.matrixWorld,
      src = this.ptri[q];
    const P = [],
      Cc = [],
      v = new T.Vector3(),
      nrm = new T.Vector3(),
      cen = new T.Vector3(),
      avgN = new T.Vector3();
    for (let t = 0; t < src.length; t += 3) {
      const a = src[t],
        b = src[t + 1],
        c = src[t + 2];
      if (wax[a] < 0.04 || wax[b] < 0.04 || wax[c] < 0.04) continue;
      for (const i of [a, b, c]) {
        v.set(
          pos[i * 3] + nor[i * 3] * 0.014,
          pos[i * 3 + 1] + nor[i * 3 + 1] * 0.014,
          pos[i * 3 + 2] + nor[i * 3 + 2] * 0.014,
        ).applyMatrix4(mw);
        P.push(v.x, v.y, v.z);
        cen.add(v);
        nrm.set(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]).transformDirection(mw);
        avgN.add(nrm);
        Cc.push(wc[i * 3], wc[i * 3 + 1], wc[i * 3 + 2]);
      }
    }
    for (let i = 0; i < this.N; i++) if (this.ps[i] === q) wax[i] = 0;
    this.qst[q] = 0;
    this.waxDirty = true;
    if (P.length < 9) return;
    const n = P.length / 3;
    cen.multiplyScalar(1 / n);
    for (let i = 0; i < P.length; i += 3) {
      P[i] -= cen.x;
      P[i + 1] -= cen.y;
      P[i + 2] -= cen.z;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3));
    g.computeVertexNormals();
    shell(g, cen, avgN.normalize(), boost);
  }
  shedAll(boost) {
    this.paintWax();
    this.group.updateMatrixWorld(true);
    for (let q = 0; q < this.KS; q++) if (this.qw[q] >= 4) this.breakPiece(q, boost);
    this.wax.fill(0);
    this.resetPlates();
    this.waxDirty = true;
  }
  updateDecor() {
    const p = this.g.attributes.position.array,
      n = this.g.attributes.normal.array,
      q = new T.Quaternion(),
      nv = new T.Vector3();
    for (const dc of this.decor) {
      const i3 = dc.vi * 3;
      if (dc.abs) {
        dc.m.position.set(p[i3] - this.rest[i3], p[i3 + 1] - this.rest[i3 + 1], p[i3 + 2] - this.rest[i3 + 2]);
        continue;
      }
      nv.set(n[i3], n[i3 + 1], n[i3 + 2]);
      dc.m.position.set(p[i3] + nv.x * dc.off, p[i3 + 1] + nv.y * dc.off, p[i3 + 2] + nv.z * dc.off);
      if (dc.orient) {
        q.setFromUnitVectors(UP, nv.normalize());
        dc.m.quaternion.copy(q);
        dc.m.quaternion.multiply(dc.spin);
      }
    }
  }
  paintWax() {
    if (!this.waxDirty) return;
    this.waxDirty = false;
    const { N, base, wax, wc } = this,
      col = this.g.attributes.color.array,
      aw = this.g.attributes.aWax.array;
    let sum = 0;
    this.pw.fill(0);
    this.qw.fill(0);
    for (let i = 0; i < N; i++) {
      const i3 = i * 3,
        w = wax[i];
      if (w < 0.01) {
        col[i3] = base[i3];
        col[i3 + 1] = base[i3 + 1];
        col[i3 + 2] = base[i3 + 2];
        aw[i] = 0;
        continue;
      }
      const p = this.pb[i],
        sg = this.stage[p];
      if (w > 0.04) {
        if (this.pw[p] < 65535) this.pw[p]++;
        if (this.qw[this.ps[i]] < 65535) this.qw[this.ps[i]]++;
      }
      const al = Math.min(0.92, this.wa[i] * (0.55 + 0.3 * Math.min(w, 3))),
        k = 1;
      col[i3] = (base[i3] + (wc[i3] - base[i3]) * al) * k;
      col[i3 + 1] = (base[i3 + 1] + (wc[i3 + 1] - base[i3 + 1]) * al) * k;
      col[i3 + 2] = (base[i3 + 2] + (wc[i3 + 2] - base[i3 + 2]) * al) * k;
      aw[i] = Math.min(1, w);
      sum += Math.min(1, w);
    }
    this.g.attributes.color.needsUpdate = true;
    this.g.attributes.aWax.needsUpdate = true;
    this.waxAvg = sum / N;
    this.mat.clearcoat = Math.max(0.02, this.def.cc, this.waxAvg * 0.9);
  }
  addWax(i, amt, col, alpha) {
    if (this.wax[i] < 0.04 && this.stage) {
      const p = this.pb[i];
      if (this.pw[p] < 8) {
        this.stage[p] = 0;
        this.cu.uStage.value[p] = 0;
        this.pst[p] = 0;
      }
      this.qst[this.ps[i]] = 0;
    }
    const w = this.wax[i],
      nw = Math.min(3, w + amt),
      f = amt / (w + amt),
      i3 = i * 3;
    this.wc[i3] += (col.r - this.wc[i3]) * f;
    this.wc[i3 + 1] += (col.g - this.wc[i3 + 1]) * f;
    this.wc[i3 + 2] += (col.b - this.wc[i3 + 2]) * f;
    this.wa[i] += (alpha - this.wa[i]) * f;
    this.wax[i] = nw;
    this.waxDirty = true;
  }
}

export { Squishy };
