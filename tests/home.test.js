// The home page: first screen, section order, facts, and that it reads without JavaScript.
const test = require('node:test');
const assert = require('node:assert');
const { read, json, text } = require('./helpers');
const facts = json('data/facts.json');
const pitches = json('data/pitches.json').pitches;
const html = read('index.html');
const t = text(html);

test('AT1.1, AT7.1: first screen has the name, the headline, the story line, three proof points, resume, LinkedIn and email', () => {
  const hero = html.slice(html.indexOf('class="hero"'), html.indexOf('id="work"'));
  const h = text(hero);
  assert.ok(h.includes(facts.name)); assert.ok(h.includes(facts.subline)); assert.ok(h.includes(facts.oneLine));
  assert.ok(new RegExp('<h1[^>]*>' + facts.headline.replace(/[.]/g, '\\.') + '</h1>').test(hero), 'the headline says what he does');
  assert.strictEqual((html.match(/<h1/g) || []).length, 1, 'one main headline');
  assert.strictEqual((hero.match(/<li>/g) || []).length, 3);
  assert.ok(hero.includes(facts.resume) && hero.includes(facts.linkedin) && hero.includes('mailto:' + facts.email));
  assert.ok(h.includes(facts.availability));
});

test('AT7.2: each proof point is a link to the section that holds its evidence, worded as in facts.json', () => {
  const hero = html.slice(html.indexOf('class="hero"'), html.indexOf('id="work"'));
  assert.strictEqual(facts.proof.length, 3);
  for (const p of facts.proof) {
    assert.ok(hero.includes(`<a href="${p.href}"><b>${p.figure}</b><span>${p.text}</span>`), p.figure);
    assert.ok(html.includes(`id="${p.href.slice(1)}"`), p.href + ' exists on the page');
  }
  // The figures on the proof points appear again in the evidence they point to.
  const skill = text(read('projects/equity-research.html'));
  assert.ok(skill.includes('78') && skill.includes('19 companies'));
  assert.ok(t.includes('78 logged live runs') && t.includes('19 companies'));
});

test('AT7.3: one filled button on the first screen; LinkedIn and email are plain links', () => {
  const hero = html.slice(html.indexOf('class="hero"'), html.indexOf('id="work"'));
  assert.strictEqual((hero.match(/class="btn[ "]/g) || []).length, 1);
  assert.ok(/class="btn primary" href="[^"]+\.pdf">Resume <em>PDF · \d+ KB<\/em>/.test(hero));
  assert.strictEqual((hero.match(/class="quiet"/g) || []).length, 2);
  assert.ok(/\.quiet \{[^}]*min-height: 44px/.test(read('assets/site.css')));
});

test('AT7.4, AT7.8, AT7.10: the workbook picture is real, sized, eager and light; the first screen is under 300 KB with no web font or animation', () => {
  const fs = require('node:fs'); const path = require('node:path');
  const size = (p) => fs.statSync(path.join(__dirname, '..', p)).size;
  const hero = html.slice(html.indexOf('class="hero"'), html.indexOf('id="work"'));
  const img = hero.match(/<a class="artefact" href="projects\/equity-research\.html">\s*<img ([^>]+)>/);
  assert.ok(img, 'picture links to the case study');
  assert.ok(/src="assets\/skill-cover-hero\.png"/.test(img[1]) && /width="\d+"/.test(img[1]) && /height="\d+"/.test(img[1]) && /alt="[^"]{20,}"/.test(img[1]));
  assert.ok(!/loading="lazy"/.test(hero), 'nothing on the first screen is lazy-loaded');
  assert.ok(size('assets/skill-cover-hero.png') < 80 * 1024);
  const first = ['index.html', 'assets/site.css', 'assets/site.js', 'assets/photo-small.jpg', 'assets/skill-cover-hero.png', 'assets/favicon.svg'];
  const total = first.reduce((n, p) => n + size(p), 0);
  assert.ok(total < 300 * 1024, 'first screen files are ' + total + ' bytes');
  const css = read('assets/site.css');
  assert.ok(!/@font-face|fonts\.googleapis|@keyframes|animation:/.test(css + html), 'no web font and no animation');
  assert.ok(!/<script[^>]*>[^<]*document\.write/.test(html));
});

test('AT7.7: home section headings state a finding, not a bare label', () => {
  const heads = [...html.matchAll(/<h2 id="[^"]+">([^<]+)<\/h2>/g)].map((m) => m[1]);
  assert.strictEqual(heads.length, 6);
  for (const h of heads) {
    assert.ok(h.split(' ').length >= 5, 'too short to say anything: ' + h);
    assert.ok(!/^(Projects|Work|Experience|Background|Contact|About|Get in touch)\b/i.test(h), h);
    assert.ok(!/\b(ahead|behind)\b/i.test(h), 'ahead or behind must come from live prices: ' + h);
  }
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
    assert.ok(t.includes('$' + p.entryPrice.toFixed(2)) && t.includes('$' + p.target.toFixed(2)), p.ticker + ' prices');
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
  const work = html.split('id="experience"')[1].split('class="rows tools"')[0];
  const jobs = work.split('<div class="row">').slice(1).map(text);
  assert.strictEqual(jobs.length, facts.roles.length);
  for (const [i, role] of facts.roles.entries()) {
    for (const detail of [role.org, role.title, role.dates]) {
      assert.ok(jobs[i].includes(detail), role.org + ' — ' + detail);
    }
  }
  for (const e of facts.education) { assert.ok(t.includes(e.school)); assert.ok(t.includes(e.dates)); }
  const mba = text(html.split('id="smith-mba"')[1].split('<div class="row">')[0]);
  const smith = facts.education.find(e => e.degree === 'MBA');
  assert.ok(mba.includes(smith.school) && mba.includes(smith.dates) && mba.includes('GPA 3.68'));
  assert.strictEqual(smith.activities.length, 2);
  for (const a of smith.activities) {
    for (const detail of [a.org, a.title, a.dates, a.label]) assert.ok(mba.includes(detail), detail);
  }
  assert.ok(!/Mayer Fund|Teaching Assistant/i.test(work), 'MBA activities belong under the degree');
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

test('Founder dates agree with the employment timeline and the Amazon role falls between the two', () => {
  const record = html.split('id="founder"')[1].split('</section>')[0];
  for (const [id, org, dates] of [
    ['rohini', 'Rohini Infratech', 'Jul 2018 – Aug 2020'],
    ['finom', 'Finom Foods', 'Nov 2021 – Jun 2024']
  ]) {
    const row = text(record.split('id="' + id + '"')[1].split('<div class="row"')[0]);
    assert.ok(row.includes(org) && row.includes(dates));
    assert.strictEqual(facts.roles.find(r => r.org === org).dates, dates);
  }
  const i = facts.roles.findIndex(r => r.org === 'Amazon Development Centre India');
  assert.strictEqual(facts.roles[i].dates, 'Aug 2020 – Nov 2021');
  assert.strictEqual(facts.roles[i - 1].org, 'Finom Foods');
  assert.strictEqual(facts.roles[i + 1].org, 'Rohini Infratech');
  assert.doesNotMatch(t, /nearly (six|6) years|(ten|10) months after launch|closed the firm in July 2024/i);
});
