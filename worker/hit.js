// Turns one message from the game into things to add up. Only totals are kept: no address, no id, nothing about one person.
const BOTS = /bot|crawl|spider|slurp|headless|lighthouse|facebookexternalhit/i;
const NAME = /^[\p{L}\p{M}\p{N} .'&-]{1,40}$/u;

// apps that open links inside themselves often hide where the link was, but say so in the browser's name
/** @type {[RegExp, string][]} */
const APPS = [
  [/musical_ly|bytedance|trill|tiktok/i, 'TikTok'],
  [/instagram/i, 'Instagram'],
  [/barcelona/i, 'Threads'],
  [/FBAN|FBAV|FB_IAB|messenger/i, 'Facebook'],
  [/zalo/i, 'Zalo'],
];
/** @type {[RegExp, string][]} */
const SITES = [
  [/(^|\.)tiktok\.com$/, 'TikTok'],
  [/(^|\.)instagram\.com$/, 'Instagram'],
  [/(^|\.)threads\.(net|com)$/, 'Threads'],
  [/(^|\.)(facebook\.com|messenger\.com|fb\.me)$/, 'Facebook'],
  [/(^|\.)(zalo\.me|zaloapp\.com)$/, 'Zalo'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'],
  [/(^|\.)google\.[a-z.]+$/, 'Google'],
  [/(^|\.)bing\.com$/, 'Bing'],
  [/(^|\.)(t\.co|x\.com|twitter\.com)$/, 'X'],
  [/(^|\.)reddit\.com$/, 'Reddit'],
  [/(^|\.)discord(app)?\.com$/, 'Discord'],
  [/(^|\.)github\.com$/, 'GitHub'],
];

function sourceOf(tag, referrer, agent) {
  if (typeof tag === 'string' && /^[\w-]{1,24}$/.test(tag))
    return (
      SITES.map((s) => s[1])
        .concat('Zalo')
        .find((n) => n.toLowerCase() === tag.toLowerCase()) || tag.toLowerCase()
    );
  const app = APPS.find(([r]) => r.test(agent));
  if (app) return app[1];
  if (typeof referrer !== 'string' || !/^[a-z0-9.-]{3,60}$/.test(referrer)) return 'direct';
  return SITES.find(([r]) => r.test(referrer))?.[1] || referrer.replace(/^www\./, '');
}

const deviceOf = (agent) =>
  /iPad|Tablet|Android(?!.*Mobile)/i.test(agent) ? 'tablet' : /Mobi|iPhone|Android/i.test(agent) ? 'phone' : 'computer';

/** @returns {[string, string, number][] | null} kind, name, how many; null if it makes no sense */
export function readHit(text, request, site) {
  const agent = request.headers.get('User-Agent') || '';
  if (!agent || BOTS.test(agent)) return [];
  let m;
  try {
    m = JSON.parse(text);
  } catch {
    return null;
  }
  if (m?.e === 'open') {
    /** @type {[string, string, number][]} */
    const rows = [
      ['open', site, 1],
      ['source', sourceOf(m.tag, m.ref, agent), 1],
      ['country', /^[A-Z][A-Z0-9]$/.test(request.cf?.country) ? request.cf.country : 'XX', 1],
      ['device', deviceOf(agent), 1],
    ];
    // days since this browser was last here: 0 is a second visit today, which is nobody new today
    if (m.gap === -1) rows.push(['gap', 'new', 1]);
    else if (Number.isInteger(m.gap) && m.gap > 0) rows.push(['gap', String(Math.min(9999, m.gap)), 1]);
    return rows;
  }
  if (m?.e === 'play') {
    /** @type {[string, string, number][]} */
    const rows = [];
    if (m.first === true) rows.push(['players', '', 1]);
    if (m.secs > 0) rows.push(['secs', '', Math.min(3 * 3600, Math.round(m.secs))]);
    if (Array.isArray(m.toys))
      for (const t of new Set(m.toys.slice(0, 80))) if (typeof t === 'string' && NAME.test(t)) rows.push(['toy', t, 1]);
    return rows;
  }
  return null;
}
