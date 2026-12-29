// Keeps the numbers: for each day, how many times each thing happened.
import { DurableObject } from 'cloudflare:workers';

const HOUR = 3600e3;
const ZONE = 7 * HOUR; // a day starts at midnight in Vietnam; the same number is in src/game/visits.js
const MOST = 150; // different names kept for one kind of thing in one day, so nobody can fill it with rubbish
const WAIT = 3e3; // hits are gathered this long and written together: a busy day costs far fewer writes. Keep it well under 10 s, when Cloudflare puts a quiet counter to sleep and what it had in mind is gone

const today = () => Math.floor((Date.now() + ZONE) / (24 * HOUR));
const hour = () => String(Math.floor(((Date.now() + ZONE) / HOUR) % 24)).padStart(2, '0');

/** @extends {DurableObject<Env>} */
export class Counter extends DurableObject {
  /** @type {Map<string, number>} */
  waiting = new Map();
  due = false;

  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(
      'CREATE TABLE IF NOT EXISTS counts (day INTEGER, kind TEXT, name TEXT, n INTEGER, PRIMARY KEY (day, kind, name)) WITHOUT ROWID',
    );
  }

  /** @param {[string, string, number][]} rows */
  async add(rows) {
    const day = today();
    if (rows[0][0] === 'open') rows.push(['hour', hour(), 1]);
    for (const [kind, name, n] of rows) {
      const key = JSON.stringify([day, kind, name]);
      this.waiting.set(key, (this.waiting.get(key) || 0) + n);
    }
    if (this.due) return;
    this.due = true;
    await this.ctx.storage.setAlarm(Date.now() + WAIT);
  }

  alarm() {
    this.write();
    this.due = false;
  }

  write() {
    this.ctx.storage.transactionSync(() => {
      const known = {};
      for (const [key, n] of this.waiting) {
        let [day, kind, name] = JSON.parse(key);
        const names = (known[day + kind] ??= new Set(
          this.sql
            .exec('SELECT name FROM counts WHERE day = ? AND kind = ?', day, kind)
            .toArray()
            .map((r) => r.name),
        ));
        if (!names.has(name) && names.size >= MOST) name = 'other';
        names.add(name);
        this.sql.exec('INSERT INTO counts VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET n = n + excluded.n', day, kind, name, n);
      }
    });
    this.waiting.clear();
  }

  /** the last so many days, today included; 0 is everything */
  stats(days) {
    this.write();
    const to = today();
    const first = /** @type {number} */ (this.sql.exec('SELECT MIN(day) AS d FROM counts').one().d ?? to);
    const from = days ? Math.max(first, to - days + 1) : first;
    const lists = {};
    for (const kind of ['toy', 'source', 'country', 'device', 'hour'])
      lists[kind] = this.sql
        .exec(
          'SELECT name, SUM(n) AS n FROM counts WHERE kind = ? AND day BETWEEN ? AND ? GROUP BY name ORDER BY n DESC',
          kind,
          from,
          to,
        )
        .toArray();
    return {
      from,
      to,
      first,
      now: this.sums(from, to),
      // the same number of days before, only if the counting had already begun
      before: days && to - 2 * days + 1 >= first ? this.sums(from - days, from - 1) : null,
      daily: this.daily(from, to),
      lists,
    };
  }

  sums(from, to) {
    const of = {};
    for (const r of this.sql.exec('SELECT kind, SUM(n) AS n FROM counts WHERE day BETWEEN ? AND ? GROUP BY kind', from, to))
      of[/** @type {string} */ (r.kind)] = r.n;
    // Different people in these days: count each one on their first day here, the day when they had last come before 'from'.
    let people = 0;
    let fresh = 0;
    for (const r of this.gaps(from, to)) {
      if (r.name === 'new') fresh += r.n;
      if (r.name === 'new' || Number(r.name) > r.day - from) people += r.n;
    }
    return { opens: of.open || 0, people, fresh, players: of.players || 0, secs: of.secs || 0 };
  }

  daily(from, to) {
    const out = Array.from({ length: to - from + 1 }, (_, i) => ({ day: from + i, opens: 0, people: 0, fresh: 0 }));
    for (const r of this.sql.exec(
      "SELECT day, SUM(n) AS n FROM counts WHERE kind = 'open' AND day BETWEEN ? AND ? GROUP BY day",
      from,
      to,
    ))
      out[/** @type {number} */ (r.day) - from].opens = /** @type {number} */ (r.n);
    for (const r of this.gaps(from, to)) {
      out[r.day - from].people += r.n;
      if (r.name === 'new') out[r.day - from].fresh += r.n;
    }
    return out;
  }

  /** @returns {{ day: number, name: string, n: number }[]} */
  gaps(from, to) {
    // @ts-ignore: what a row holds is up to the query
    return this.sql.exec("SELECT day, name, n FROM counts WHERE kind = 'gap' AND day BETWEEN ? AND ?", from, to).toArray();
  }
}
