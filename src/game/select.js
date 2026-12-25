import { A } from '../audio/player.js';
import { PR } from '../audio/profiles.js';
import { holder } from '../render/scene.js';
import { forget, getSq, loadToy, needsFile, usePictures } from '../toys/cache.js';
import { madeToy } from '../toys/made.js';
import { SQ } from '../toys/index.js';
import { MOST_LAYERS, WAX } from '../toys/waxes.js';
import { clearHintUsed, fillShelf, markLoading, syncUI } from '../ui/shelf.js';
import { keep, score } from './score.js';
import { go, phaseName, releaseAll } from './phases.js';
import { choice, stageState as S } from './state.js';

let wanted = -1; // the last toy asked for, so a slow download never replaces a newer pick

export function select(i) {
  releaseAll();
  wanted = i;
  if (phaseName() === 'dip') {
    // let the toy come out of the wax first
    setTimeout(() => wanted === i && select(i), 200);
    return;
  }
  const def = SQ[i];
  if (needsFile(def)) {
    if (!S.cur) syncUI(); // the first toy of all: show the tools while it downloads
    markLoading(i, true);
    loadToy(def).finally(() => {
      markLoading(i, false);
      if (wanted === i) select(i);
    });
    return;
  }
  if (S.cur) {
    go('play'); // finishes whatever the old toy was doing, so it is whole when it comes back
    holder.remove(S.cur.group);
  }
  choice.i = i;
  S.cur = getSq(i);
  usePictures(i);
  S.popPressure = 0;
  S.cur.inflate = 0;
  holder.add(S.cur.group);
  S.yaw = def.yaw;
  S.pitch = def.pitch;
  S.spin = 0;
  go('appear');
  A.profile(PR[def.snd]);
  if (S.started) A.boing();
  syncUI();
  save();
}

// Put a made squishy on the shelf. While someone is still making it there is only one, always last, that keeps changing.
let trying = -1;
export function addMade(code) {
  const had = SQ.findIndex((d) => d.made === code);
  if (had >= 0) return had;
  const def = madeToy(code);
  if (!def) return choice.i;
  if (trying >= 0) {
    if (choice.i === trying && S.cur) {
      go('play');
      S.cur = null;
    }
    forget(trying);
    SQ[trying] = def;
  } else trying = SQ.push(def) - 1;
  fillShelf();
  return trying;
}
// done making: keep it if it was kept
export function dropMade() {
  if (trying < 0) return;
  const i = trying;
  trying = -1;
  if (!score.made.includes(SQ[i].made)) removeMade(i);
}
export function removeMade(i) {
  if (!SQ[i]?.made) return;
  score.made = score.made.filter((c) => c !== SQ[i].made);
  keep();
  if (choice.i === i) {
    go('play');
    S.cur = null;
  }
  forget(i, true);
  SQ.splice(i, 1);
  if (choice.i > i) choice.i--;
  fillShelf();
  if (!S.cur) select(0);
  else syncUI();
}
export function putMadeOnShelf() {
  for (const code of score.made) {
    const def = SQ.some((d) => d.made === code) ? null : madeToy(code);
    if (def) SQ.push(def);
  }
}

export function setMode(mode) {
  releaseAll();
  if (mode !== choice.mode) clearHintUsed();
  choice.mode = mode;
  syncUI();
  save();
}

export function setLayers(n) {
  choice.layers = Math.max(1, Math.min(MOST_LAYERS, n));
  syncUI();
  save();
}

export function pickWax(i) {
  choice.wax = i;
  syncUI();
  save();
}

// inside Claude the last toy is remembered between versions of the page
const hot = window.claude?.hot;
export function save() {
  try {
    hot?.snapshot?.(() => ({ i: choice.i, mode: choice.mode, wax: choice.wax, layers: choice.layers }));
  } catch {}
}
export function restore(begin) {
  const boot = (d) => {
    if (d && d.i != null) {
      choice.mode = d.mode || 'squeeze';
      choice.wax = WAX[d.wax] ? d.wax : 1;
      choice.layers = d.layers || 3;
    }
    const i = d && d.i != null ? Math.min(d.i, SQ.length - 1) : 0;
    begin(SQ[i].hidden ? 0 : i);
  };
  if (hot?.ready) hot.ready(boot);
  else boot(hot?.data ?? {});
}
