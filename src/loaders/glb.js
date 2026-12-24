import * as T from '../lib/three.js';
import { C } from '../lib/util.js';

/* Characters made in a 3D program: a .glb with one mesh and one material (colour, normal and roughness/metal pictures inside,
   or a colour painted on every point and no pictures).
   The file is read here, so no extra library is needed. It is scaled to toy size and stands on its feet.
   Bones and animations are ignored. Keep a model under about 30,000 points: every point is moved on every frame.
   Until it loads, or if it can't, the plain shape from the list stands in. */
/** @returns {Promise<any>} */
function glbParts(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a glb');
  const jl = dv.getUint32(12, true),
    j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))),
    bin = 28 + jl;
  const acc = (i) => {
    const a = j.accessors[i],
      v = j.bufferViews[a.bufferView],
      K = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType],
      n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    if (!K || !n || (v.byteStride && v.byteStride !== K.BYTES_PER_ELEMENT * n)) throw new Error('glb layout not supported');
    const o = bin + (v.byteOffset || 0) + (a.byteOffset || 0);
    return new K(buf.slice(o, o + a.count * n * K.BYTES_PER_ELEMENT));
  };
  // painted models carry a colour on every point (linear light) instead of a picture; gives r,g,b from 0 to 1
  const cols = (i) => {
    if (i === undefined) return null;
    const a = acc(i),
      n = j.accessors[i].type === 'VEC4' ? 4 : 3,
      k = a instanceof Uint16Array ? 1 / 65535 : 1,
      N = a.length / n,
      o = new Float32Array(N * 3);
    for (let q = 0; q < N; q++) for (let c = 0; c < 3; c++) o[q * 3 + c] = a[q * n + c] * k;
    return o;
  };
  const all = j.meshes[0].primitives,
    pr = all[0],
    m = j.materials[pr.material],
    pbr = m.pbrMetallicRoughness || {};
  const img = (t, srgb) => {
    if (!t) return Promise.resolve(null);
    const im = j.images[j.textures[t.index].source],
      v = j.bufferViews[im.bufferView];
    const url = URL.createObjectURL(
      new Blob([new Uint8Array(buf, bin + (v.byteOffset || 0), v.byteLength)], { type: im.mimeType }),
    );
    return new Promise((ok, no) =>
      new T.TextureLoader().load(
        url,
        (x) => {
          URL.revokeObjectURL(url);
          x.flipY = false;
          if (srgb) x.colorSpace = T.SRGBColorSpace;
          x.anisotropy = 4;
          ok(x);
        },
        undefined,
        no,
      ),
    );
  };
  const pictures = () => Promise.all([img(pbr.baseColorTexture, true), img(m.normalTexture), img(pbr.metallicRoughnessTexture)]);
  // a toy can come in several parts, named by their materials: 'top' (solid), 'float' (solid, rides the water) and 'clear' (see-through)
  let parts = null;
  if (all.length > 1) {
    let nv = 0,
      ni = 0;
    parts = [];
    const L = all
      .map((q) => ({
        name: j.materials[q.material].name,
        pos: acc(q.attributes.POSITION),
        nor: acc(q.attributes.NORMAL),
        col: cols(q.attributes.COLOR_0),
        uv: q.attributes.TEXCOORD_0 === undefined ? null : acc(q.attributes.TEXCOORD_0),
        ix: acc(q.indices),
      }))
      .sort((a, b) => Number(a.name === 'clear') - Number(b.name === 'clear'));
    for (const q of L) {
      nv += q.pos.length;
      ni += q.ix.length;
    }
    const pos = new Float32Array(nv),
      nor = new Float32Array(nv),
      col = new Float32Array(nv).fill(1), // a part with a picture keeps white points
      uv = pbr.baseColorTexture ? new Float32Array((nv / 3) * 2) : null,
      ix = new Uint32Array(ni);
    let v = 0,
      i = 0;
    for (const q of L) {
      pos.set(q.pos, v);
      nor.set(q.nor, v);
      if (q.col) col.set(q.col, v);
      if (uv && q.uv) uv.set(q.uv, (v / 3) * 2);
      for (let k = 0; k < q.ix.length; k++) ix[i + k] = q.ix[k] + v / 3;
      parts.push({ name: q.name, v0: v / 3, v1: (v + q.pos.length) / 3, i0: i, n: q.ix.length });
      v += q.pos.length;
      i += q.ix.length;
    }
    return pictures().then(([map, nmap, orm]) => ({ pos, nor, col, uv, ix, map, nmap, orm, parts }));
  }
  return pictures().then(([map, nmap, orm]) => ({
    pos: acc(pr.attributes.POSITION),
    nor: pr.attributes.NORMAL === undefined ? null : acc(pr.attributes.NORMAL),
    uv: pr.attributes.TEXCOORD_0 === undefined ? null : acc(pr.attributes.TEXCOORD_0),
    col: cols(pr.attributes.COLOR_0),
    ix: acc(pr.indices),
    heads: j.asset.extras?.heads,
    map,
    nmap,
    orm,
  }));
}
function loadGlb(def) {
  if (!window.fetch) return;
  def.pending = fetch(def.glb)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.arrayBuffer();
    })
    .then(glbParts)
    .then(({ pos, nor, uv, col, ix, map, nmap, orm, parts, heads }) => {
      const nv = pos.length / 3,
        lo = [1e9, 1e9, 1e9],
        hi = [-1e9, -1e9, -1e9];
      for (let i = 0; i < pos.length; i++) {
        const k = i % 3;
        lo[k] = Math.min(lo[k], pos[i]);
        hi[k] = Math.max(hi[k], pos[i]);
      }
      // characters are sized by height and stand on their feet; a long toy gives its width instead and sits in the middle, like the butters
      const sc = def.wide ? def.wide / (hi[0] - lo[0]) : 1.66 / (hi[1] - lo[1]),
        mid = [(lo[0] + hi[0]) / 2, def.wide ? (lo[1] + hi[1]) / 2 + 0.1 / sc : lo[1] + 0.86 / sc, (lo[2] + hi[2]) / 2];
      for (let i = 0; i < pos.length; i++) pos[i] = (pos[i] - mid[i % 3]) * sc;
      const weld = new Int32Array(nv),
        seen = new Map();
      for (let i = 0; i < nv; i++) {
        const k = Math.round(pos[i * 3] * 2e4) + ',' + Math.round(pos[i * 3 + 1] * 2e4) + ',' + Math.round(pos[i * 3 + 2] * 2e4);
        if (!col || !nor || map) {
          if (!seen.has(k)) seen.set(k, i);
          weld[i] = seen.get(k);
          continue;
        }
        // painted models: only join points that face about the same way, so raised lettering keeps its crisp edges
        let L = seen.get(k);
        if (!L) seen.set(k, (L = []));
        let w = L.find((q) => nor[q * 3] * nor[i * 3] + nor[q * 3 + 1] * nor[i * 3 + 1] + nor[q * 3 + 2] * nor[i * 3 + 2] > 0.5);
        if (w === undefined) L.push((w = i));
        weld[i] = w;
      }
      const paint = new T.Color();
      def.parts = parts;
      def.place = (p) => [(p[0] - mid[0]) * sc, (p[1] - mid[1]) * sc, (p[2] - mid[2]) * sc];
      def.sc = sc;
      // where the flowers are, for petals that blow away
      def.heads = (heads || []).map((h) => ({ at: new T.Vector3(...def.place(h)), color: C(h[3]) }));
      Object.assign(def, {
        shape: () => {
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.BufferAttribute(pos.slice(), 3));
          if (uv) g.setAttribute('uv', new T.BufferAttribute(uv, 2));
          g.setIndex(new T.BufferAttribute(ix, 1));
          g.userData.weld = weld;
          if (parts) for (const q of parts) g.addGroup(q.i0, q.n, q.name === 'clear' ? 1 : q.name === 'float' ? 2 : 0);
          return g;
        },
        color: col
          ? (p, n, i) => paint.setRGB(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]).convertLinearToSRGB()
          : () => '#ffffff',
        map,
        nmap,
        orm,
        painted: !!col && !map,
        grain: 0,
        smoothSwell: true,
      });
      def.ready = true;
    })
    .catch((e) => {
      console.warn('glb', def.glb, e);
      def.ready = true;
    });
}

export { loadGlb };
