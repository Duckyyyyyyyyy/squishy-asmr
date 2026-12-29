interface Env {
  ASSETS: Fetcher;
  COUNTER: DurableObjectNamespace<import('./counter.js').Counter>;
  /** the password for the numbers page; set in the Cloudflare dashboard, never in this repo */
  STATS_KEY?: string;
}
