// The smooth outside of a peel or a shell, over a toy with furrows and a face: for every point, how far out the peel
// lies from it, and which way the peel faces there.
import * as T from '../lib/three.js';

/**
 * @param {Float32Array} rest @param {any} g
 * @param {(x: number, y: number, z: number) => number} shape how far out it is in a direction, as a part of half the toy's height
 */
export function makeHull(rest, g, shape) {
  g.computeBoundingBox();
  const mid = g.boundingBox.getCenter(new T.Vector3());
  const half = g.boundingBox.getSize(new T.Vector3()).y / 2;
  const N = rest.length;
  const out = new Float32Array(N);
  const n = new Float32Array(N);
  const p = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const d = new T.Vector3();
  const a = new T.Vector3();
  const b = new T.Vector3();
  const spot = (to, v) => {
    v.normalize();
    return to.copy(v).multiplyScalar(shape(v.x, v.y, v.z) * half);
  };
  for (let i = 0; i < N; i += 3) {
    d.set(rest[i] - mid.x, rest[i + 1] - mid.y, rest[i + 2] - mid.z);
    const r = d.length();
    d.divideScalar(r || 1);
    a.set(d.y, d.z, d.x).cross(d).normalize();
    b.crossVectors(d, a);
    spot(p[0], d.clone());
    d.clone()
      .multiplyScalar(Math.max(0, p[0].length() - r))
      .toArray(out, i);
    spot(p[1], d.clone().addScaledVector(a, 0.03));
    spot(p[2], d.clone().addScaledVector(b, 0.03));
    p[1].sub(p[0]).cross(p[2].sub(p[0])).normalize();
    if (p[1].dot(d) < 0) p[1].negate();
    p[1].toArray(n, i);
  }
  g.setAttribute('aOut', new T.BufferAttribute(out, 3));
  g.setAttribute('aHn', new T.BufferAttribute(n, 3));
  return { out, n };
}
