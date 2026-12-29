// The numbers page: asks worker/ for the totals and draws them. In Vietnamese, for the owner of the game.
import { SKIP } from '../game/visits-key.js';

const HOME = 'https://fuwafuwa-squishy.ducky0216.workers.dev';
if (location.hostname.endsWith('github.io')) location.replace(`${HOME}/stats`); // only Cloudflare has the numbers

const KEY = 'squish-stats-key';
const $ = (s) => /** @type {HTMLElement} */ (document.querySelector(s));
const store = {
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k, v) => {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {}
  },
};

let key = store.get(KEY) || '';
let days = 7;
let asked = 0;

/** @returns {any} */
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'style') e.style.cssText = v;
    else if (k in e) e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids.filter((k) => k != null));
  return e;
}

const num = (n) => n.toLocaleString('vi-VN');
const part = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '0%');
const date = (d, long) =>
  new Date(d * 864e5).toLocaleDateString('vi-VN', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'numeric',
    ...(long && { weekday: 'long' }),
  });
const long = (s) => (s < 60 ? `${Math.round(s)} giây` : `${Math.floor(s / 60)} phút ${Math.round(s % 60)} giây`);

const countries = new Intl.DisplayNames('vi', { type: 'region' });
const NAMES = {
  direct: 'Gõ link hoặc không rõ',
  other: 'Khác',
  phone: 'Điện thoại',
  computer: 'Máy tính',
  tablet: 'Máy tính bảng',
  XX: 'Không rõ',
  T1: 'Mạng ẩn danh Tor',
  'Made by players': 'Con tự làm',
};
const nameOf = (kind, n) => {
  if (NAMES[n]) return NAMES[n];
  try {
    return kind === 'country' ? countries.of(n) : n;
  } catch {
    return n;
  }
};

function rank(kind, title, rows, none, of = 'lượt') {
  const box = el('section', {}, el('h2', {}, title));
  if (!rows.length) return (box.append(el('p', { className: 'quiet' }, none)), box);
  const most = rows[0].n;
  const all = rows.reduce((a, r) => a + r.n, 0);
  const table = (list) =>
    el(
      'table',
      { className: 'rank' },
      el(
        'tbody',
        {},
        ...list.map((r) =>
          el(
            'tr',
            { title: `${num(r.n)} ${of}, ${part(r.n, all)}` },
            el('th', { scope: 'row' }, nameOf(kind, r.name)),
            el('td', {}, el('s', { style: `--w:${(100 * r.n) / most}%` })),
            el('td', {}, num(r.n)),
          ),
        ),
      ),
    );
  box.append(table(rows.slice(0, 8)));
  if (rows.length > 8) box.append(el('details', {}, el('summary', {}, `Xem thêm ${rows.length - 8}`), table(rows.slice(8))));
  return box;
}

// a round number at or above the highest column, that halves to a whole one
function topOf(most) {
  if (most <= 2) return 2;
  const p = 10 ** Math.floor(Math.log10(most));
  for (const k of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (k * p >= most && (k * p) % 2 === 0) return k * p;
  return 2 * Math.ceil(most / 2);
}

/** @param {{ n: number, name: string, more?: string }[]} cols */
function columns(cols, ticks) {
  const top = topOf(Math.max(...cols.map((c) => c.n)));
  const box = el('div', { className: 'chart' });
  const tip = el('div', { className: 'tip', hidden: true });
  const plot = el(
    'div',
    { className: 'plot' },
    ...[top, top / 2].map((v) => el('i', { style: `bottom:${(100 * v) / top}%` }, el('span', {}, num(v)))),
  );
  for (const c of cols) {
    const col = el('div', {
      className: 'col',
      tabIndex: 0,
      role: 'img',
      'aria-label': `${c.name}: ${num(c.n)}. ${c.more || ''}`,
      style: `--h:${(100 * c.n) / top}%`,
    });
    const show = () => {
      tip.replaceChildren(el('b', {}, num(c.n)), c.name, ...(c.more ? [el('br'), c.more] : []));
      tip.hidden = false;
      const x = 40 + col.offsetLeft + col.offsetWidth / 2 - tip.offsetWidth / 2;
      tip.style.left = `${Math.max(0, Math.min(box.clientWidth - tip.offsetWidth, x))}px`;
    };
    col.onpointerenter = show;
    col.onfocus = show;
    col.onpointerleave = col.onblur = () => (tip.hidden = true);
    plot.append(col);
  }
  box.append(plot, el('div', { className: 'ticks' }, ...ticks.map((t) => el('span', {}, t))), tip);
  return box;
}

function byDay(d) {
  // more than three months: one column for each week. People are added up over the week, so opens are shown there instead.
  const weeks = d.daily.length > 92;
  const groups = [];
  for (let i = d.daily.length; i > 0; i -= weeks ? 7 : 1) groups.unshift(d.daily.slice(Math.max(0, i - (weeks ? 7 : 1)), i));
  const cols = groups.map((g) => {
    const opens = g.reduce((a, r) => a + r.opens, 0);
    const [a, b] = [g[0], g[g.length - 1]];
    return weeks
      ? { n: opens, name: `${date(a.day)} đến ${date(b.day)}` }
      : { n: a.people, name: date(a.day, true), more: `${num(opens)} lượt mở, ${num(a.fresh)} người mới` };
  });
  const mid = d.daily[Math.floor((d.daily.length - 1) / 2)].day;
  const ticks =
    d.daily.length > 4 ? [date(d.from), date(mid), 'Hôm nay'] : d.daily.length > 1 ? [date(d.from), 'Hôm nay'] : ['Hôm nay'];
  const row = (r) => el('tr', {}, ...[date(r.day), num(r.people), num(r.opens), num(r.fresh)].map((t) => el('td', {}, t)));
  return el(
    'section',
    {},
    el('h2', {}, weeks ? 'Lượt mở mỗi tuần' : 'Số người vào mỗi ngày'),
    columns(cols, ticks),
    el(
      'details',
      {},
      el('summary', {}, 'Xem dạng bảng'),
      el(
        'table',
        { className: 'days' },
        el('thead', {}, el('tr', {}, ...['Ngày', 'Người', 'Lượt mở', 'Người mới'].map((t) => el('th', { scope: 'col' }, t)))),
        el('tbody', {}, ...[...d.daily].reverse().map(row)),
      ),
    ),
  );
}

function byHour(d) {
  const n = Object.fromEntries(d.lists.hour.map((r) => [Number(r.name), r.n]));
  const cols = Array.from({ length: 24 }, (_, h) => ({ n: n[h] || 0, name: `${h} giờ đến ${h + 1} giờ`, more: 'lượt mở' }));
  const best = cols.reduce((a, c, h) => (c.n > cols[a].n ? h : a), 0);
  return el(
    'section',
    {},
    el('h2', {}, days === 1 ? `Lượt mở theo giờ, đông nhất lúc ${best} giờ` : `Trong ngày, đông nhất lúc ${best} giờ`),
    columns(cols, ['0 giờ', '6 giờ', '12 giờ', '18 giờ', '24 giờ']),
  );
}

function change(now, before) {
  if (!before) return null;
  const span = days === 1 ? 'cả ngày hôm qua' : `${days} ngày trước đó`;
  // today is not over yet, so it cannot be held against a whole day
  const by = days === 1 ? 0 : now - before.people;
  if (!before.people || !by)
    return el('p', { className: 'delta' }, `${span[0].toUpperCase() + span.slice(1)}: ${num(before.people)} người`);
  const text = `${by > 0 ? '▲' : '▼'} ${Math.round((100 * Math.abs(by)) / before.people)}%`;
  return el(
    'p',
    { className: 'delta' },
    el('b', { className: by > 0 ? 'up' : 'down' }, text),
    ` so với ${span} (${num(before.people)} người)`,
  );
}

function draw(d) {
  const s = d.now;
  const fact = (name, value, more) => el('div', {}, el('dt', {}, name), el('dd', {}, value, el('small', {}, more)));
  const kids = [
    el(
      'section',
      { className: 'hero' },
      el('b', {}, num(s.people)),
      el('span', {}, 'người đã vào chơi'),
      change(s.people, d.before),
    ),
  ];
  if (!s.opens) kids.push(el('p', { className: 'quiet' }, 'Chưa có ai trong khoảng này. Số mới hiện lên sau khoảng 10 giây.'));
  else
    kids.push(
      el(
        'dl',
        { className: 'facts' },
        fact(
          'Lượt mở game',
          num(s.opens),
          s.people ? `${(s.opens / s.people).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} lượt mỗi người` : '',
        ),
        fact('Người mới', num(s.fresh), `${part(s.fresh, s.people)} số người vào`),
        fact('Có bóp thử', part(Math.min(s.players, s.opens), s.opens), `${num(s.players)} lượt mở có chạm vào squishy`),
        fact('Chơi trung bình', s.players ? long(s.secs / s.players) : '0 giây', 'mỗi lượt có chơi'),
      ),
      ...(days === 1 ? [byHour(d)] : [byDay(d)]),
      el(
        'div',
        { className: 'pair' },
        rank('toy', 'Con được chơi nhiều nhất', d.lists.toy, 'Chưa ai chạm vào con nào.'),
        rank('source', 'Đến từ đâu', d.lists.source, ''),
        rank('country', 'Quốc gia', d.lists.country, ''),
        rank('device', 'Thiết bị', d.lists.device, ''),
      ),
      ...(days === 1 ? [] : [byHour(d)]),
    );
  $('#report').replaceChildren(...kids);
}

function show(id) {
  for (const s of ['door', 'setup', 'numbers']) $(`#${s}`).hidden = s !== id;
  if (id === 'door') $('#key').focus();
}

async function load() {
  if (!key) return show('door');
  const mine = ++asked;
  for (const b of document.querySelectorAll('#range button'))
    b.setAttribute('aria-pressed', String(Number(/** @type {HTMLElement} */ (b).dataset.days) === days));
  $('#report').classList.add('old');
  try {
    const r = await fetch(`/api/stats?days=${days}`, { headers: { Authorization: `Bearer ${encodeURIComponent(key)}` } });
    if (mine !== asked) return;
    if (r.status === 503 && (await r.json().catch(() => ({}))).error === 'no-key') return show('setup');
    if (r.status === 401) {
      key = '';
      store.set(KEY, null);
      $('#wrong').textContent = 'Mật khẩu chưa đúng, thử lại nha.';
      return show('door');
    }
    if (!r.ok) throw 0;
    const d = await r.json();
    if (mine !== asked) return;
    store.set(KEY, key);
    $('#wrong').textContent = $('#trouble').textContent = '';
    show('numbers');
    draw(d);
    $('#again').textContent = `↻ Cập nhật lúc ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
    $('#again').setAttribute('aria-label', 'Tải lại số liệu');
    $('#report').classList.remove('old');
  } catch {
    if (mine !== asked) return;
    show('numbers');
    $('#trouble').textContent = 'Chưa lấy được số liệu. Kiểm tra mạng rồi bấm chọn lại khoảng thời gian.';
  }
}

$('#door').onsubmit = (e) => {
  e.preventDefault();
  key = /** @type {HTMLInputElement} */ ($('#key')).value;
  load();
};
$('#range').onclick = (e) => {
  const b = /** @type {HTMLElement} */ (e.target).closest('button');
  if (!b) return;
  days = Number(b.dataset.days);
  load();
};
$('#again').onclick = load;
$('#out').onclick = () => {
  key = '';
  store.set(KEY, null);
  /** @type {HTMLInputElement} */ ($('#key')).value = '';
  show('door');
};
const skip = /** @type {HTMLInputElement} */ ($('#skip'));
skip.checked = !!store.get(SKIP);
skip.onchange = () => store.set(SKIP, skip.checked ? '1' : null);
document.addEventListener('visibilitychange', () => !document.hidden && key && load());
load();
