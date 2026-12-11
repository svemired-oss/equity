// The home page: first screen, section order, facts, and that it reads without JavaScript.
const test = require('node:test');
const assert = require('node:assert');
const { read, json, text } = require('./helpers');
const facts = json('data/facts.json');
const pitches = json('data/pitches.json').pitches;
const html = read('index.html');
const t = text(html);

test('AT1.1: name, header, story line, three proof points, resume, LinkedIn and email', () => {
  const hero = html.slice(html.indexOf('class="hero"'), html.indexOf('id="work"'));
  const h = text(hero);
  assert.ok(h.includes(facts.name)); assert.ok(h.includes(facts.header)); assert.ok(h.includes(facts.oneLine));
  assert.strictEqual((hero.match(/<li>/g) || []).length, 3);
  for (const s of ['3 of 3', 'Nearly 6 years', '1 small exit']) assert.ok(h.includes(s), s);
  assert.ok(hero.includes(facts.resume) && hero.includes(facts.linkedin) && hero.includes('mailto:' + facts.email));
});

test('AT1.2: sections in order: skill, founder record, calls, weather, background, contact', () => {
  const order = ['id="work"', 'id="founder"', 'id="calls"', 'id="weather"', 'id="background"', 'id="contact"'].map((s) => html.indexOf(s));
  assert.ok(order.every((n) => n > 0));
  assert.deepStrictEqual([...order].sort((a, b) => a - b), order);
});

test('AT1.4, AT2.1: pitch names, calls, dates, prices, targets and links are in the HTML itself', () => {
  for (const p of pitches) {
    assert.ok(t.includes(p.company), p.company);
    assert.ok(html.includes(`href="${p.page}"`), p.page);
    assert.ok(t.includes('$' + p.pitchPrice.toFixed(2)) && t.includes('$' + p.target.toFixed(2)), p.ticker + ' prices');
    assert.ok(html.includes(`data-latest="${p.ticker}"`) && html.includes(`data-return="${p.ticker}"`));
  }
  assert.ok(t.includes('BUY') && t.includes('SELL'));
});

test('AT3.1, AT4.1: both case studies are one click from the home page', () => {
  assert.ok(html.includes('href="projects/equity-research.html"'));
  assert.ok(html.includes('href="projects/weather.html"'));
});

test('AT2.8: sector result wording, student-managed label, Materials shown', () => {
  assert.ok(t.includes('outperformed the sector benchmark by 26.5 points (49.96% vs 23.42%)'));
  assert.ok(t.includes('student-managed'));
  assert.ok(t.includes('6.90%') && t.includes('15.84%'));
});

test('AT5.2, AT5.5: titles, dates, GPA and labels match the facts file', () => {
  for (const r of facts.roles) {
    assert.ok(t.includes(r.title), r.title);
    assert.ok(t.includes(r.dates), r.org + ' dates');
    assert.ok(t.includes(r.org), r.org);
  }
  for (const e of facts.education) { assert.ok(t.includes(e.school)); assert.ok(t.includes(e.dates)); }
  assert.ok(t.includes('GPA 3.68'));
  assert.ok(/Student-managed fund[^.]*\./.test(t) && t.includes('not full-time employment'));
  assert.ok(t.includes('Graduate assistantship'));
  assert.ok(t.includes(facts.availability));
});

test('AT5.4: the resume button opens the resume file', () => {
  assert.ok(html.includes(`href="${facts.resume}"`));
});

test('AT5.6: founder record states sizes and endings', () => {
  const f = text(html.slice(html.indexOf('id="founder"'), html.indexOf('id="background"')));
  for (const s of [...facts.founderRecord.rohini, ...facts.founderRecord.finom]) assert.ok(f.includes(s), s);
  for (const n of facts.numbers) assert.ok(t.includes(n), 'shared number ' + n);
});
