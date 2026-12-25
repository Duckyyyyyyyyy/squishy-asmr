// Counts what you have done, on this device only. The collection book and the special colours read it.
const KEY = 'squish-lab';
const blank = { cracked: 0, seen: {}, waxed: {}, popped: {}, bags: 0, made: [], stamps: {} };
/** @type {any} */
export const score = { ...blank };
try {
  Object.assign(score, JSON.parse(localStorage.getItem(KEY) || '{}'));
} catch {}

let timer = 0;
export function keep() {
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(score));
    } catch {}
  }, 400);
}

const listeners = [];
export const onScore = (f) => listeners.push(f);
export function count(what, name) {
  if (name === undefined) score[what]++;
  else score[what][name] = (score[what][name] || 0) + 1;
  keep();
  for (const f of listeners) f(what, name);
}
// a piece of coat snapped or dropped
export const onCrack = (kind, name) => {
  count(kind === 'fall' ? 'dropped' : 'cracked');
  if (kind === 'crack' && !score.waxed[name]) count('waxed', name);
};
score.dropped ??= 0;
