import * as T from '../lib/three.js';
import { C } from '../lib/util.js';
import { nearest } from '../shapes/geometry.js';

// small meshes that ride on a squishy: toppings, sprinkles, stars
const UP = new T.Vector3(0, 1, 0);
function deco(sq, geo, col, at, o = {}) {
  const m = new T.Mesh(
    geo,
    o.mat || new T.MeshPhysicalMaterial({ color: C(col), roughness: o.r ?? 0.35, clearcoat: o.cc ?? 0.5 }),
  );
  if (o.s) m.scale.set(.../** @type {[number, number, number]} */ (o.s));
  const vi = o.vi ?? nearest(sq.rest, ...at);
  sq.group.add(m);
  sq.decor.push({
    m,
    vi,
    off: o.off || 0,
    orient: !!o.orient,
    spin: new T.Quaternion().setFromAxisAngle(UP, o.spin || 0),
    abs: !!o.abs,
    dx: o.exact ? new T.Vector3(at[0] - sq.rest[vi * 3], 0, at[2] - sq.rest[vi * 3 + 2]) : null,
  });
}

export { UP, deco };
