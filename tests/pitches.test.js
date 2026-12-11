// Pitch pages and the return maths.
const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const { read, json, text, ROOT } = require('./helpers');
const site = require('../assets/site.js');
const pitches = json('data/pitches.json').pitches;
const models = json('data/models.json').models;
const prices = json('data/prices.json');

test('AT2.2: data/models.json equals the workbooks (re-read by the Python script)', (t) => {
  let out;
  try { out = execFileSync('python3', ['tools/extract_models.py', '--check'], { cwd: ROOT, encoding: 'utf8' }); }
  catch (e) { if (e.code === 'ENOENT') return t.skip('python3 not installed'); throw e; }
  assert.match(out, /matches the workbooks/);
});

test('AT2.2: each pitch page shows the model figures from models.json', () => {
  for (const p of pitches) {
    const h = read(p.page), t = text(h), m = models[p.ticker];
    assert.ok(h.includes(`data-model="${p.ticker}"`));
    for (const s of ['$' + m.valuePerShare.toFixed(2), '$' + m.value12Month.toFixed(2), (m.costOfEquity * 100).toFixed(2) + '%', (m.terminalGrowth * 100).toFixed(1) + '%'])
      assert.ok(t.includes(s), `${p.page} should show ${s}`);
    assert.ok(h.includes('data-m="chart"'));
    assert.ok(m.revenue.length >= 8 && m.revenue.some((r) => r.forecast) && m.revenue.some((r) => !r.forecast));
  }
});

test('AT2.3: each pitch page links its model, and its report where one is published', () => {
  for (const p of pitches) {
    const h = read(p.page);
    if (p.report) assert.ok(h.includes('../' + p.report.replace(/ /g, '%20')), p.report);
    else assert.ok(!/\.pdf"/.test(h), p.page + ' should not link a report');
    assert.ok(h.includes('../' + p.model.replace(/ /g, '%20')), p.model);
  }
});

test('AT2.4: pages with returns show as-of, hypothetical, not investment advice and the method', () => {
  for (const page of ['index.html', ...pitches.map((p) => p.page)]) {
    const h = read(page), t = text(h);
    assert.ok(h.includes('data-asof'), page);
    for (const s of ['hypothetical', 'not investment advice', 'Entry is at the pitch-date price', 'Dividends are excluded', 'return is inverted', 'FDX + 0.5 × FDXF'])
      assert.ok(t.includes(s), `${page}: ${s}`);
  }
});

test('AT2.5: FedEx return is FDX + 0.5 x FDXF against the pre-spin pitch price', () => {
  const fdx = pitches.find((p) => p.ticker === 'FDX');
  const r = site.pitchReturn(fdx, { FDX: 300, FDXF: 100 });
  assert.strictEqual(r.value, 350);
  assert.ok(Math.abs(r.ret - (350 - 249.31) / 249.31 * 100) < 1e-9);
  assert.strictEqual(site.pitchReturn(fdx, { FDX: 300 }), null, 'no FDXF price means no return shown');
  assert.ok(text(read('pitches/fdx.html')).includes('FDX + 0.5 × FDXF'));
});

test('AT2.4: a SELL gains when the price falls', () => {
  const ecl = pitches.find((p) => p.ticker === 'ECL');
  assert.ok(site.pitchReturn(ecl, { ECL: 200 }).ret > 0);
  assert.ok(site.pitchReturn(ecl, { ECL: 300 }).ret < 0);
});

test('AT2.6: missing or old prices give no return', () => {
  const gd = pitches.find((p) => p.ticker === 'GD');
  assert.strictEqual(site.pitchReturn(gd, {}), null);
  const day = (s) => new Date(s + 'T12:00:00Z');
  assert.strictEqual(site.isStale('2026-12-10', day('2026-12-11')), false);
  assert.strictEqual(site.isStale('2026-12-10', day('2026-12-14')), false, 'a weekend is fine');
  assert.strictEqual(site.isStale('2026-12-01', day('2026-12-11')), true);
  assert.strictEqual(site.isStale(undefined, day('2026-12-11')), true);
});

test('the saved price file has every ticker the pitches need', () => {
  assert.match(prices.asOf, /^\d{4}-\d{2}-\d{2}$/);
  for (const p of pitches) {
    assert.ok(prices.prices[p.ticker] > 0, p.ticker);
    if (p.spinoff) assert.ok(prices.prices[p.spinoff.ticker] > 0, p.spinoff.ticker);
  }
});
