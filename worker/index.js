// Runs on Cloudflare, only for addresses under /api/. Everything else is a plain file and never gets here.
//   POST /api/hit    the game says somebody opened it or played (src/game/visits.js)
//   GET  /api/stats  the numbers, for whoever knows STATS_KEY (src/stats/)
import { readHit } from './hit.js';
export { Counter } from './counter.js';

const FRIENDS = ['https://duckyyyyyyyyy.github.io']; // other places the same game lives

/** @type {ExportedHandler<Env>} */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/hit' && request.method === 'POST') return hit(request, env, url);
    if (url.pathname === '/api/stats' && request.method === 'GET') return stats(request, env, url);
    if (url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    return env.ASSETS.fetch(request);
  },
};

const counter = (env) => env.COUNTER.get(env.COUNTER.idFromName('all'));

async function hit(request, env, url) {
  const from = request.headers.get('Origin');
  const site = from === url.origin ? 'cloudflare' : FRIENDS.includes(from) ? 'github' : '';
  if (!site) return new Response(null, { status: 403 });
  const text = await request.text();
  const rows = text.length < 4000 && readHit(text, request, site);
  if (!rows) return new Response(null, { status: 400 });
  if (rows.length) await counter(env).add(rows);
  return new Response(null, { status: 204 });
}

async function stats(request, env, url) {
  const reply = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
  if (!env.STATS_KEY) return reply({ error: 'no-key' }, 503);
  let given = '';
  try {
    given = decodeURIComponent((request.headers.get('Authorization') || '').replace(/^Bearer /, '')); // a password may have accents
  } catch {}
  if (!(await same(given, env.STATS_KEY))) {
    await new Promise((r) => setTimeout(r, 700)); // slows down guessing
    return reply({ error: 'wrong-key' }, 401);
  }
  const days = Math.min(3650, Math.max(0, Math.floor(Number(url.searchParams.get('days')) || 0)));
  return reply(await counter(env).stats(days));
}

// compares without giving away, by how long it takes, how much of a guess was right
async function same(a, b) {
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));
  return crypto.subtle.timingSafeEqual(x, y);
}
