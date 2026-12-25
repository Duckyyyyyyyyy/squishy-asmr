// Toys are made the first time they are needed, and then kept.
import { loadGlb } from '../loaders/glb.js';
import { loadScan } from '../loaders/scan.js';
import { Squishy } from '../physics/squishy.js';
import { SQ } from './index.js';

const made = [];

export function getSq(i) {
  return (made[i] ??= new Squishy(SQ[i]));
}

export const isMade = (i) => !!made[i];

// does this toy still have a file to fetch before it can be made?
export const needsFile = (def) => (def.glb || def.scan) && !def.ready;

// Fetch a toy's 3D file. Only toys that are picked are fetched, and only once.
// If it can't be fetched the toy is still marked ready, and its plain stand-in shape is used.
export function loadToy(def) {
  if (!needsFile(def)) return Promise.resolve();
  if (!def.pending) (def.scan ? loadScan : loadGlb)(def);
  return def.pending || Promise.resolve();
}

// Pictures take a lot of a phone's memory. Only the last few toys keep theirs on the graphics chip;
// the others are sent there again by three.js when they are picked again.
const KEEP = 3;
const recent = [];
export function usePictures(i) {
  const at = recent.indexOf(i);
  if (at >= 0) recent.splice(at, 1);
  recent.unshift(i);
  for (const old of recent.splice(KEEP)) for (const t of [SQ[old].map, SQ[old].nmap, SQ[old].orm]) t?.dispose();
}

// a squishy somebody made was changed or taken off the shelf
export function forget(i, remove = false) {
  const old = made[i];
  if (old) {
    old.shell.clear();
    old.group.removeFromParent();
    old.group.traverse((o) => {
      if (!(/** @type {any} */ (o).isMesh)) return;
      const m = /** @type {any} */ (o);
      m.geometry.dispose();
      for (const x of [m.material].flat()) x.dispose();
    });
  }
  if (remove) made.splice(i, 1);
  else delete made[i];
  const at = recent.indexOf(i);
  if (at >= 0) recent.splice(at, 1);
}
