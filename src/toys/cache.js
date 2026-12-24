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
