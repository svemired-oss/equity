// Pitch pages and the return maths.
const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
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
    for (const s of ['hypothetical', 'not investment advice', 'entry is the fund\'s own purchase date and price', 'Dividends are excluded', 'return is inverted', 'FDX + 0.5 × FDXF'])
      assert.ok(t.includes(s), `${page}: ${s}`);
  }
});

test('AT2.5: FedEx return is FDX + 0.5 x FDXF against the pre-spin entry price', () => {
  const fdx = pitches.find((p) => p.ticker === 'FDX');
  const r = site.pitchReturn(fdx, { FDX: 300, FDXF: 100 });
  assert.strictEqual(r.value, 350);
  assert.ok(Math.abs(r.ret - (350 - 251.08) / 251.08 * 100) < 1e-9);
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

// A workbook that uses TODAY() or NOW() changes its valuation every time it is opened,
// so the figures on the page would stop matching the file a visitor downloads.
const zlib = require('node:zlib');
function zipEntries(file) {
  const buf = fs.readFileSync(path.join(ROOT, file));
  let end = buf.length - 22;
  while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
  let pos = buf.readUInt32LE(end + 16);
  const out = {};
  for (let n = buf.readUInt16LE(end + 10); n > 0; n--) {
    const method = buf.readUInt16LE(pos + 10), size = buf.readUInt32LE(pos + 20);
    const nameLen = buf.readUInt16LE(pos + 28), extraLen = buf.readUInt16LE(pos + 30), commentLen = buf.readUInt16LE(pos + 32);
    const local = buf.readUInt32LE(pos + 42), name = buf.toString('utf8', pos + 46, pos + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(start, start + size);
    out[name] = () => (method === 0 ? raw : zlib.inflateRawSync(raw)).toString('utf8');
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}
test('no pitch workbook uses TODAY() or NOW(), so its valuation date is fixed', () => {
  for (const p of json('data/pitches.json').pitches) {
    const entries = zipEntries(p.model);
    const sheets = Object.keys(entries).filter((n) => n.startsWith('xl/worksheets/sheet'));
    assert.ok(sheets.length > 0, p.model + ' has sheets');
    for (const s of sheets) assert.ok(!/<f[^>]*>[^<]*\b(TODAY|NOW)\(\)/i.test(entries[s]()), p.model + ' ' + s + ' has a date that changes daily');
  }
});
test('the price job asks GitHub Pages to rebuild after saving prices', () => {
  const wf = read('.github/workflows/prices.yml');
  assert.ok(/pages:\s*write/.test(wf) && wf.includes('/pages/builds'));
});

// The three buys are measured from the fund's documented purchases; these figures are the
// Date Acquired and Base Price columns of the fund performance report in this repo.
test('entry dates and prices match the fund report for the buys, and the SELL uses its pitch-date close', () => {
  const want = { GD: ['2026-03-31', 344.27, 'fund'], FDX: ['2025-10-30', 251.08, 'fund'], NEM: ['2026-03-26', 100.15, 'fund'], ECL: ['2025-10-21', 278.19, 'pitch'] };
  for (const p of pitches) {
    assert.deepStrictEqual([p.entryDate, p.entryPrice, p.entryBasis], want[p.ticker], p.ticker);
    assert.strictEqual(p.call === 'SELL' ? 'pitch' : 'fund', p.entryBasis, p.ticker + ' basis');
    const page = text(read(p.page));
    assert.ok(page.includes('$' + p.entryPrice.toFixed(2)), p.ticker + ' entry price on its page');
    assert.ok(page.includes(p.entryBasis === 'fund' ? 'Fund bought' : 'Pitched'), p.ticker + ' entry wording');
  }
});
