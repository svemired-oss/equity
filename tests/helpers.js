// Small helpers shared by the tests. No packages needed: run with `node --test`.
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const PAGES = ['index.html', '404.html', 'pitches/gd.html', 'pitches/fdx.html', 'pitches/nem.html',
  'pitches/ecl.html', 'projects/equity-research.html', 'projects/weather.html'];
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const exists = (p) => fs.existsSync(path.join(ROOT, p));
// Visible text of a page: tags, scripts and styles removed.
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
module.exports = { ROOT, PAGES, read, json, exists, text };
