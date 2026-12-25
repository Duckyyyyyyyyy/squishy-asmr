import * as T from '../lib/three.js';

/* Ducky's 3D scan of the cat: the trimmed scan mesh (models/calico-cat.json holds it as base64: int16 positions, uint16 uvs and
   triangle indices) and its photo texture. Until it loads, or if it can't, the drawn cat stands in.
   The black cat comes the same way from Ducky's own model (black_scottish_fold_v7.glb), made lighter and baked into one picture. */
function loadScan(def) {
  const S = def.scan,
    keep = { depth: def.depth, yaw: def.yaw, pitch: def.pitch, note: def.note };
  let coat = null;
  if (!window.fetch) return;
  def.pending = Promise.all([
    fetch(S.bin)
      .then((r) => {
        if (!r.ok) throw 0;
        return r.json();
      })
      .then((j) => {
        const t = atob(j.data),
          b = new Uint8Array(t.length);
        for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i);
        if (j.coat) coat = Int8Array.from(atob(j.coat), (c) => c.charCodeAt(0));
        return b.buffer;
      }),
    ...[S.tex, S.nm, S.rm].map((u) =>
      u
        ? new Promise((ok, no) => {
            new T.TextureLoader().load(u, ok, undefined, no);
          })
        : null,
    ),
  ])
    .then(([buf, tex, nm, rm]) => {
      const dv = new DataView(buf);
      if (dv.getUint32(0, true) !== 0x43535153) throw 0;
      const nv = dv.getUint32(4, true),
        nt = dv.getUint32(8, true),
        sc = dv.getFloat32(12, true);
      const q = new Int16Array(buf, 16, nv * 3),
        u = new Uint16Array(buf, 16 + nv * 6, nv * 2),
        ix = new Uint16Array(buf, 16 + nv * 10, nt * 3);
      const pos = new Float32Array(nv * 3),
        uv = new Float32Array(nv * 2);
      for (let i = 0; i < nv * 3; i++) pos[i] = (q[i] / 32767) * sc;
      for (let i = 0; i < nv * 2; i++) uv[i] = u[i] / 65535;
      const weld = new Int32Array(nv),
        seen = new Map();
      for (let i = 0; i < nv; i++) {
        const k = q[i * 3] + ',' + q[i * 3 + 1] + ',' + q[i * 3 + 2];
        if (!seen.has(k)) seen.set(k, i);
        weld[i] = seen.get(k);
      }
      tex.flipY = false;
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.needsUpdate = true;
      Object.assign(def, {
        shape: () => {
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.BufferAttribute(pos.slice(), 3));
          g.setAttribute('uv', new T.BufferAttribute(uv, 2));
          g.setIndex(new T.BufferAttribute(ix, 1));
          g.userData.weld = weld;
          return g;
        },
        post: null,
        color: () => '#ffffff',
        decor: null,
        fur: null,
        face: null,
        map: tex,
        side2: true,
        grain: 0,
        rough: 0.88,
        cc: 0,
        depth: 0.2,
        yaw: S.yaw,
        pitch: S.pitch,
        yawLim: S.yawLim,
        hollow: S.hollow,
        note: S.note,
        scanned: true,
      });
      // a model with a coat (the black cat): which way each point swells, so collar, bell, eyes and whiskers ride along
      // with the body, and how long the fur is there. Relief and gloss come from two small extra pictures.
      if (coat) {
        const sw = new Float32Array(nv * 3),
          fw = new Float32Array(nv);
        for (let i = 0; i < nv; i++) {
          for (let k = 0; k < 3; k++) sw[i * 3 + k] = coat[i * 4 + k] / 127;
          fw[i] = coat[i * 4 + 3] / 127;
        }
        for (const t of [nm, rm])
          if (t) {
            t.flipY = false;
            t.anisotropy = 4;
            t.needsUpdate = true;
          }
        Object.assign(def, { swell: sw, coatW: fw, coatN: nm, coatR: rm, fur: S.coat, side2: false, ...keep });
      }
      def.ready = true;
    })
    .catch(() => {
      def.ready = true;
    });
}

export { loadScan };
