// Tells the numbers page (worker/, src/stats/) that somebody opened the game, and what they played with.
// It sends no name and no id. The only thing kept, on this device, is the day of the last visit, so the same person is not counted twice.
import { choice } from './state.js';
import { SQ } from '../toys/index.js';
import { SKIP } from './visits-key.js';

const HOME = 'https://fuwafuwa-squishy.ducky0216.workers.dev';
const SITES = [HOME, 'https://duckyyyyyyyyy.github.io']; // add a new address of the game here, and in worker/index.js
const KEY = 'squish-visit';
const PAUSE = 30e3; // a longer wait than this between two touches is not playing
const today = () => Math.floor((Date.now() + 7 * 3600e3) / 864e5); // midnight in Vietnam, as in worker/counter.js

let on = SITES.includes(location.origin) && !navigator.webdriver;
let gap = -1;
try {
  if (localStorage.getItem(SKIP)) on = false;
  const last = Number(localStorage.getItem(KEY));
  if (last) gap = Math.max(0, today() - last);
} catch {}

// never waits for an answer, and still arrives when the page is closing; if it fails, the game does not notice
function send(m) {
  try {
    navigator.sendBeacon(`${HOME}/api/hit`, JSON.stringify(m));
  } catch {}
}

const met = new Set(); // squishies played with in this visit
let fresh = []; // the ones not sent yet
let secs = 0;
let last = 0;
let told = false;

function tell() {
  if (!fresh.length && secs < 1) return;
  send({ e: 'play', first: !told, secs: Math.round(secs), toys: fresh });
  told = true;
  fresh = [];
  secs = 0;
}

/** a finger went down on the squishy */
export function touched() {
  if (!on) return;
  const now = performance.now();
  if (last) secs += Math.min(PAUSE, now - last) / 1000;
  last = now;
  const def = SQ[choice.i];
  const name = def.made ? 'Made by players' : def.name; // what people type is theirs
  if (met.has(name)) return;
  met.add(name);
  fresh.push(name);
}

export function arrive() {
  if (!on) return;
  let ref = '';
  try {
    const from = new URL(document.referrer);
    if (from.origin !== location.origin) ref = from.hostname;
  } catch {}
  send({ e: 'open', gap, ref, tag: new URLSearchParams(location.search).get('from') || undefined });
  try {
    localStorage.setItem(KEY, String(today()));
  } catch {}
  addEventListener('visibilitychange', () => document.hidden && tell());
  addEventListener('pagehide', tell);
}
