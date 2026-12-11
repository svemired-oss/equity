// Fetches the latest closing prices and writes data/prices.json.
// Run by .github/workflows/prices.yml once per trading day. The Finnhub key is
// read from the FINNHUB_KEY environment variable (a repository secret); it is
// never written to any file. To run by hand: FINNHUB_KEY=... node tools/fetch_prices.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const key = process.env.FINNHUB_KEY;
if (!key) { console.error('FINNHUB_KEY is not set'); process.exit(1); }

const { pitches } = JSON.parse(readFileSync('data/pitches.json', 'utf8'));
const tickers = new Set();
for (const p of pitches) { tickers.add(p.ticker); if (p.spinoff) tickers.add(p.spinoff.ticker); }

const prices = {};
let latest = 0;
for (const t of tickers) {
  const res = await fetch(`https://finnhub.io/api/v1/quote?symbol=${t}`, { headers: { 'X-Finnhub-Token': key } });
  if (!res.ok) { console.error(`${t}: HTTP ${res.status}`); process.exit(1); }
  const q = await res.json();
  const price = q.c || q.pc;              // current or previous close
  if (!(price > 0)) { console.error(`${t}: no price returned`); process.exit(1); }
  prices[t] = price;
  if (q.t > latest) latest = q.t;         // time of the quote, in seconds
}
// If any ticker fails, the script stops above and the old file is kept.
const asOf = new Date((latest || Date.now() / 1000) * 1000).toISOString().slice(0, 10);
writeFileSync('data/prices.json', JSON.stringify({ asOf, source: 'Finnhub, last close', prices }, null, 2) + '\n');
console.log('wrote data/prices.json as of', asOf, prices);
