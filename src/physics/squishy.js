import * as T from '../lib/three.js';
import { clamp, hash } from '../lib/util.js';
import { Sea } from './sea.js';
import { UP } from '../render/deco.js';
import { furShells } from '../render/fur.js';
import { clearMat, swimMat } from '../render/materials.js';
import { giveStudioLight } from '../render/scene.js';
import { addWaxLayer } from '../render/wax-glsl.js';
import { sealedInside } from '../shapes/inside.js';
import { makeHull } from '../shapes/hull.js';
import { bodyNormals, mendNormals, sharedNormals, weldNormals } from '../shapes/normals.js';
import { Layers } from './layers.js';
import { Pearls } from './pearls.js';
import { Swim } from './swim.js';
import { WaxShell } from './wax-shell.js';

class Squishy {
  // set by some toys while they are being made
  /** @type {any[]} */ furTargets;
  /** @type {any[]} */ earFur;
  /** @type {any[]} */ bubbles = [];
  /** things that move by themselves on top of the soft body @type {(Layers | Pearls | Swim)[]} */
  extras = [];
  /** @type {Pearls | undefined} */ pearls;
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
    mendNormals(g);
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
    // the coat of wax: how much, and its colour and how well it covers
    g.setAttribute('aWax', new T.BufferAttribute(new Float32Array(N), 1));
    g.setAttribute('aWc', new T.BufferAttribute(new Float32Array(N * 4), 4));
    g.setAttribute('aFat', new T.BufferAttribute(new Float32Array(N), 1)); // how far the unbroken coat stands out
    g.setAttribute('aRest', new T.BufferAttribute(Float32Array.from(this.rest), 3));
    g.setAttribute('aN0', new T.BufferAttribute(Float32Array.from(g.attributes.normal.array), 3));
    // the way the coat grows out of the toy
    this.grow = sharedNormals(this.rest, g.attributes.aN0.array);
    g.setAttribute('aGrow', new T.BufferAttribute(this.grow, 3));
    // what is sealed inside a see-through toy stays clean
    this.inside = def.sealed && def.parts ? sealedInside(g, def.parts) : null;
    /** which way the coat faces: with the skin, or, for a peel, all smooth */
    this.coatN = g.attributes.aN0.array;
    /** @type {{ out: Float32Array, n: Float32Array } | null} */
    this.hull = null;
    this.uHull = { value: 0 };
    if (def.skin?.hull) this.ownHull = makeHull(this.rest, g, def.skin.hull);
    this.shell = new WaxShell(this);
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
    /** @type {Record<string, { value: any }>} */
    this.cu = {
      ...this.shell.uniforms,
      uHull: this.uHull,
      uStill: { value: 1 }, // 0 under wax: flowers in a hard coat do not sway
      uBreeze: { value: new T.Vector3(0, 0, def.field ?? 0) }, // how windy, the time, and how high the ground is
    };
    if (def.face && this.faceTex) this.cu.uFace = { value: this.faceTex };
    const face = !!this.cu.uFace;
    const coat = !!def.swell;
    mat.customProgramCacheKey = () =>
      (coat ? 'sq-coat' : face ? 'sq-face' : def.wet ? 'sq-wet' : 'sq') +
      (def.field === undefined ? '' : '-field') +
      (def.skin?.hull ? '-hull' : '');
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.cu);
      addWaxLayer(sh, !!def.skin?.hull);
      // flowers lean in the breeze: the higher above the ground, the more, in a wave that runs across the field
      if (def.field !== undefined)
        sh.vertexShader =
          'uniform vec3 uBreeze;uniform float uStill;\n' +
          sh.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            float up=uStill*max(0.,aRest.y-uBreeze.z),ph=aRest.x*3.1+aRest.z*4.3;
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
            '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uFace,vFUV).rgb,vFW);',
          );
      }
      // dark coat: the red channel of the gloss picture dims the sheen on fur
      if (coat)
        sh.fragmentShader = sh.fragmentShader.replace(
          '#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\n{float dim=mix(texture2D(roughnessMap,vRoughnessMapUv).r,1.,wxM);material.specularColor*=dim;material.specularColorBlended*=dim;}',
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
    this.mesh.receiveShadow = true; // of loose sheets of wax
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
    if (def.slide) this.extras.push(new Layers(this, def.slide));
    if (def.swim && def.parts) this.extras.push(new Swim(this, def.swim));
    if (def.pearls && this.inside) this.extras.push((this.pearls = new Pearls(this)));
    this.awake = true;
    this.waxDirty = false;
    giveStudioLight(this.group);
    this.updateDecor();
  }
  reset() {
    if (this.sea) this.sea.reset();
    for (const x of this.extras) x.reset();
    this.d.fill(0);
    this.v.fill(0);
    if (this.m) {
      this.m.fill(0);
      this.mv.fill(0);
    }
    this.wax.fill(0);
    this.shell.peeling = null;
    this.shell.layers = [];
    this.shell.clear();
    this.sq = this.sqv = 0;
    this.inflate = 0;
    this.waxDirty = true;
    this.awake = true;
  }
  step(dt, P, out) {
    const { N, rest, rn, d, v } = this,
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
    let more = 0;
    for (const x of this.extras || []) more = Math.max(more, x.step(dt, P)); // (things in the sea borrow this step and have none)
    return motion / N + more;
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
    for (const x of this.extras) x.apply(g.attributes.position.array);
    g.attributes.position.needsUpdate = true;
    if (this.m) this.tilt();
    else {
      g.computeVertexNormals();
      if (g.userData.weld) weldNormals(g);
    }
    g.attributes.normal.needsUpdate = true;
    this.shell.stiffen();
    if (this.sea) this.sea.refresh();
    this.updateDecor();
  }
  shedAll(boost, atOnce = false) {
    this.paintWax();
    this.group.updateMatrixWorld(true);
    this.shell.shed(boost, atOnce);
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
  // hand the coat to the graphics chip and count how much wax each piece of the shell has
  paintWax() {
    if (!this.waxDirty) return;
    this.waxDirty = false;
    const { N, wax, wc, wa, shell } = this,
      { piece, points, gone } = shell,
      { aWax, aWc, aFat } = this.g.attributes,
      fat = aFat.array,
      { thick } = shell,
      amount = aWax.array,
      col = aWc.array;
    let sum = 0;
    points.fill(0);
    for (let i = 0; i < N; i++) {
      const w = wax[i],
        i3 = i * 3,
        i4 = i * 4;
      // where a shard fell off the wax stays in the picture and the shader cuts the hole, so its edge is clean
      fat[i] = gone[piece[i]] || shell.sheets[piece[i]] ? 0 : thick * Math.min(1, w);
      if (gone[piece[i]] && w < 0.01) continue;
      amount[i] = Math.min(1, w);
      if (w < 0.01) continue;
      sum += amount[i];
      if (w > 0.04) points[piece[i]]++;
      col[i4] = wc[i3];
      col[i4 + 1] = wc[i3 + 1];
      col[i4 + 2] = wc[i3 + 2];
      col[i4 + 3] = 1 - (1 - wa[i]) ** (0.3 + 0.65 * Math.min(w, 2.5));
    }
    aWax.needsUpdate = true;
    aWc.needsUpdate = true;
    aFat.needsUpdate = true;
    this.waxAvg = sum / N;
  }
  // a peel is smooth and fills the furrows under it; wax follows them
  wearHull(on) {
    this.hull = (on && this.ownHull) || null;
    this.coatN = this.hull ? this.hull.n : this.g.attributes.aN0.array;
    this.uHull.value = this.hull ? 1 : 0;
  }
  // the coat it is born with
  putOnSkin() {
    const { skin } = this.def;
    if (!skin || this.waxAvg > 0.01) return;
    this.shell.layers = [];
    this.shell.clear();
    this.shell.setKind(skin);
    for (const c of skin.layers) this.addCoat(new T.Color(c).convertSRGBToLinear(), skin.a ?? 1);
    if (skin.on) this.onlyWhere(skin);
    const { cap } = skin;
    if (cap) {
      // the green star where the stalk was
      const c = new T.Color(cap.c).convertSRGBToLinear();
      this.g.computeBoundingBox();
      const top = this.g.boundingBox.max.y;
      for (let i = 0; i < this.N; i++) {
        const x = this.rest[i * 3];
        const z = this.rest[i * 3 + 2];
        if (this.rest[i * 3 + 1] > top * 0.5 && Math.hypot(x, z) < cap.r) this.wc.set([c.r, c.g, c.b], i * 3);
      }
    }
    this.paintWax();
  }
  // a coat on one part only, like the burnt sugar on a creme brulee: brown in patches, and nothing anywhere else
  /** @param {NonNullable<Toy['skin']>} skin */
  onlyWhere({ on, wide, burnt }) {
    this.g.computeBoundingBox();
    const { min, max } = this.g.boundingBox;
    const mm = wide / (max.x - min.x);
    const dark = burnt && new T.Color(burnt).convertSRGBToLinear();
    const cx = (min.x + max.x) / 2;
    const cz = (min.z + max.z) / 2;
    for (let i = 0; i < this.N; i++) {
      const x = (this.rest[i * 3] - cx) * mm;
      const z = (this.rest[i * 3 + 2] - cz) * mm;
      if (!on(Math.hypot(x, z), (this.rest[i * 3 + 1] - min.y) * mm, z)) {
        this.wax[i] = 0;
        this.wa[i] = 0;
        continue;
      }
      if (!dark) continue;
      const spot = Math.sin(x * 0.21 + 2 * Math.sin(z * 0.13)) + Math.sin(z * 0.27 + 1.7 * Math.sin(x * 0.11 + 2));
      const f = Math.min(0.85, Math.max(0, spot * 0.55));
      this.wc[i * 3] += (dark.r - this.wc[i * 3]) * f;
      this.wc[i * 3 + 1] += (dark.g - this.wc[i * 3 + 1]) * f;
      this.wc[i * 3 + 2] += (dark.b - this.wc[i * 3 + 2]) * f;
    }
  }
  // one more dip: the whole toy gets a layer
  addCoat(col, alpha) {
    const { shell } = this,
      first = !shell.layers.length;
    shell.addLayer(col);
    for (let i = 0; i < this.N; i++) {
      if (this.inside && this.inside[i]) continue;
      const i3 = i * 3,
        // the new colour mostly hides the old one, as far as it covers at all
        f = first ? 1 : 0.35 + 0.65 * alpha;
      this.wc[i3] += (col.r - this.wc[i3]) * f;
      this.wc[i3 + 1] += (col.g - this.wc[i3 + 1]) * f;
      this.wc[i3 + 2] += (col.b - this.wc[i3 + 2]) * f;
      this.wa[i] = Math.min(0.995, first ? alpha : 1 - (1 - this.wa[i]) * (1 - alpha * 0.8));
      this.wax[i] = 1;
    }
    this.waxDirty = true;
  }
  addWax(i, amt, col, alpha) {
    if (this.inside && this.inside[i]) return;
    const q = this.shell.piece[i];
    if (this.shell.gone[q]) this.shell.heal(q);
    const w = this.wax[i],
      nw = Math.min(3, w + amt),
      f = amt / (w + amt),
      i3 = i * 3;
    this.wc[i3] += (col.r - this.wc[i3]) * f;
    this.wc[i3 + 1] += (col.g - this.wc[i3 + 1]) * f;
    this.wc[i3 + 2] += (col.b - this.wc[i3 + 2]) * f;
    this.wa[i] = Math.min(0.995, this.wa[i] + (alpha - this.wa[i]) * f);
    this.wax[i] = nw;
    this.waxDirty = true;
  }
}

export { Squishy };
