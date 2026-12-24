// The two case-study pages.
const test = require('node:test');
const assert = require('node:assert');
const { read, text, exists } = require('./helpers');

const order = (t, parts) => {
  const idx = parts.map((s) => t.indexOf(s));
  assert.ok(idx.every((n) => n >= 0), 'missing part: ' + parts[idx.findIndex((n) => n < 0)]);
  assert.deepStrictEqual([...idx].sort((a, b) => a - b), idx, 'parts out of order');
};

test('AT3.2: skill page parts in order', () => {
  order(text(read('projects/equity-research.html')), ['The problem', 'What it builds', 'How it works', 'How it was tested', 'Results', 'Limits', 'Try it Se']);
});

test('AT3.3: skill page distinguishes the original v1.18 case study from the cumulative test record', () => {
  const t = text(read('projects/equity-research.html'));
  // Dated milestones and paired rounds from svemired-oss/equity-research/TESTING.md.
  for (const s of ['Version 1.18', 'December 9, 2026', '78 logged live runs', '19 companies', '18 versions',
    'December 16, 2026', '101 logged live runs', '22 companies', 'versions 1.16 and 1.17', '13 of 16 pairs',
    '12 of 16 gave the same rating', 'about 2,000 live formulas',
    '56%', '2.8%', '21.3%', '1.3%', '8.0%', 'DO NOT BUY', '12.4 to 12.6%', '13.28%', '$382.57', '15 to 35 minutes', 'about 15% apart'])
    assert.ok(t.includes(s), s);
});

test('AT3.4: tour image, example workbook, repository and install links', () => {
  const h = read('projects/equity-research.html');
  assert.ok(h.includes('skill-workbook-tour.gif') && exists('assets/skill-workbook-tour.gif'));
  assert.ok(h.includes('../examples/HD%20model.xlsx') && exists('examples/HD model.xlsx'));
  assert.ok(h.includes('href="https://github.com/svemired-oss/equity-research"'));
  assert.ok(h.includes('#try-it-4-steps-about-2-minutes'));
});

test('AT3.5, AT3.6: limits stated; no claim of outside users', () => {
  const t = text(read('projects/equity-research.html'));
  for (const s of ['U.S. non-financial companies only', 'Two runs of the same ticker can differ', 'not investment advice', 'it is not usage by others'])
    assert.ok(t.includes(s), s);
  for (const p of ['projects/equity-research.html', 'index.html'])
    assert.ok(!/\b(users|downloads|adopted by|used by|customers)\b/i.test(text(read(p)).replace('it is not usage by others', '')), p + ' implies adoption');
});

test('AT4.2: weather page leads with the question and the answer, then data, method, result, limits, live link', () => {
  const h = read('projects/weather.html'), t = text(h);
  order(t, ['Does weather move stocks?', 'Too small to detect', 'Data and method', 'The result', 'Limits']);
  assert.ok(h.includes('href="https://weather-is-it.svemired.workers.dev/"'));
});

test('AT4.3: weather page numbers match the live site (read 2026-12-11)', () => {
  const t = text(read('projects/weather.html'));
  // Figures on the live site on the build day: v4.0.0 bundle (5819 and 41271 found in the live page), og image text, and its README.
  for (const s of ['23 years', '5,819', '8 markets, 16 cities', '−3.5 bp', '−9.6 to +2.6 bp', 'p = 0.26', '41,271', '+0.6 bp', '−2.2 to +3.4 bp',
    '0 of 7', '$3.50', '$8.70', '−5.3 bp', '140'])
    assert.ok(t.includes(s), s);
});

test('AT4.4: no forecast or trading claim', () => {
  const t = text(read('projects/weather.html'));
  assert.ok(t.includes('No forecast and no trading claim is made'));
  assert.ok(t.includes('not investment advice'));
});
