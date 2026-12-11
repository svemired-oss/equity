// Checks every page for the things the spec requires: tags, links, banned words, shared header.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, PAGES, read, json, exists, text } = require('./helpers');
const facts = json('data/facts.json');

const attr = (html, re) => [...html.matchAll(re)].map((m) => m[1]);

test('T1: every page file exists', () => {
  for (const p of PAGES) assert.ok(exists(p), p);
});

test('AT6.1: every page has title, description, link-preview tags and a favicon', () => {
  for (const p of PAGES) {
    const h = read(p);
    assert.match(h, /<title>[^<]{10,}<\/title>/, p + ' title');
    for (const tag of ['name="description"', 'property="og:title"', 'property="og:description"', 'property="og:image"', 'rel="icon"'])
      assert.ok(h.includes(tag), `${p} is missing ${tag}`);
  }
  assert.ok(exists('assets/og-card.png') && exists('assets/favicon.svg'));
  // PNG width and height sit at bytes 16-23 of the file.
  const png = fs.readFileSync(path.join(ROOT, 'assets/og-card.png'));
  assert.deepStrictEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 627]);
});

test('AT6.4: every internal link, image and download points at a file that exists', () => {
  for (const p of PAGES) {
    if (p === '404.html') continue; // its links are absolute on purpose
    const h = read(p);
    const refs = attr(h, /(?:href|src)="([^"]+)"/g).filter((u) => !/^(https?:|mailto:|tel:|#)/.test(u));
    for (const u of refs) {
      const file = decodeURIComponent(u.split('#')[0]);
      const target = path.join(path.dirname(path.join(ROOT, p)), file);
      assert.ok(fs.existsSync(target), `${p} links to missing file ${u}`);
      const id = u.split('#')[1];
      if (id && file.endsWith('.html')) assert.ok(fs.readFileSync(target, 'utf8').includes(`id="${id}"`), `${p}: no #${id} in ${file}`);
    }
  }
});

test('AT6.3: every image has alt text', () => {
  for (const p of PAGES) for (const img of read(p).match(/<img[^>]*>/g) || [])
    assert.match(img, /alt="[^"]{5,}"/, `${p}: ${img}`);
});

test('AT2.3: every PDF and XLSX download states its type and size', () => {
  for (const p of PAGES) {
    const links = read(p).match(/<a [^>]*href="[^"]+\.(?:pdf|xlsx)"[^>]*>[\s\S]*?<\/a>/g) || [];
    for (const a of links) assert.match(text(a), /(PDF|XLSX) · \d+(\.\d)? (KB|MB)/, `${p}: ${text(a)}`);
  }
});

test('AT2.7: no API key or token in any file served to visitors', () => {
  const served = [...PAGES, 'assets/site.js', 'data/prices.json', 'data/pitches.json', 'data/models.json', 'tools/fetch_prices.mjs', '.github/workflows/prices.yml'];
  for (const p of served) {
    const h = read(p);
    assert.ok(!/token=|[?&]apikey=/i.test(h), p + ' has a token in a URL');
    assert.ok(!/["'][a-z0-9]{30,}["']/.test(h), p + ' has a long key-like string');
  }
});

test('AT2.8, AT5.1, AT5.6: banned words and stale phrases appear nowhere', () => {
  for (const p of PAGES) {
    const t = text(read(p));
    for (const w of facts.banned) assert.ok(!new RegExp(w.replace(/[$+]/g, '\\$&'), 'i').test(t), `${p} contains "${w}"`);
    assert.ok(!/\bPresent\b/.test(t), `${p} still says Present`);
  }
});

test('AT5.3: every LinkedIn link is the one correct address', () => {
  for (const p of PAGES) for (const u of attr(read(p), /href="([^"]*linkedin[^"]*)"/g))
    assert.strictEqual(u, facts.linkedin, p);
});

test('AT6.5 (part): header navigation and footer are the same on every page', () => {
  const norm = (p) => {
    const h = read(p);
    const nav = h.match(/<nav class="site-nav"[\s\S]*?<\/nav>/)[0];
    const foot = h.match(/<footer[\s\S]*?<\/footer>/)[0];
    return (nav + foot).replace(/href="(?:\.\.\/|https:\/\/svemired-oss\.github\.io\/equity\/)/g, 'href="');
  };
  const home = norm('index.html');
  for (const p of PAGES) assert.strictEqual(norm(p), home, p);
});

test('AT6.5: duplicates and backups are gone; README explains upkeep', () => {
  for (const f of ['index.backup.html', 'Ecolab pitch v2.pdf', 'GD pitch report v2.pdf', 'NEM pitch report 1.pdf', 'Fedex upload.pdf', 'Sravan_Vemireddy_Equity_Research_Resume.pdf'])
    assert.ok(!exists(f), f + ' should be removed');
  const r = read('README.md');
  assert.match(r, /edit a pitch/i); assert.match(r, /resume/i);
});

test('AT6.6: the not-found page links home', () => {
  assert.match(read('404.html'), /href="https:\/\/svemired-oss\.github\.io\/equity\/"/);
});

test('AT6.2 (part): tap targets are at least 44px in the stylesheet', () => {
  const css = read('assets/site.css');
  assert.match(css, /\.site-nav a \{[^}]*min-height: 44px/);
  assert.match(css, /\.btn \{[^}]*min-height: 46px/);
  assert.match(css, /\.more \{[^}]*min-height: 44px/);
});

test('AT6.3: text colours meet 4.5:1 contrast on the page and card backgrounds', () => {
  const css = read('assets/site.css');
  const v = (name) => css.match(new RegExp('--' + name + ': (#[0-9a-f]{6})'))[1];
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const fg of ['ink', 'muted', 'gold', 'pos', 'neg']) for (const bg of ['paper', 'card', 'gold-soft']) {
    if (bg === 'gold-soft' && fg !== 'ink') continue; // only navy text sits on the soft gold chips
    assert.ok(ratio(v(fg), v(bg)) >= 4.5, `${fg} on ${bg} is ${ratio(v(fg), v(bg)).toFixed(2)}:1`);
  }
  assert.ok(ratio('#ffffff', v('ink')) >= 4.5 && ratio('#d6dbe6', v('ink')) >= 4.5, 'button text on navy');
  assert.ok(ratio(v('pos'), '#e3f1e7') >= 4.5 && ratio(v('neg'), '#f7e4e4') >= 4.5, 'BUY and SELL tags');
});
