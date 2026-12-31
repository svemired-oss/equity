// The home page: first screen, section order, facts, and that it reads without JavaScript.
const test = require('node:test');
const assert = require('node:assert');
const { read, json, text } = require('./helpers');
const facts = json('data/facts.json');
const pitches = json('data/pitches.json').pitches;
const html = read('index.html');
const t = text(html);


const hero = html.slice(0, html.indexOf('id="founder"'));
const intro = text(hero);
const css = read('assets/home.css');
const script = read('assets/home.js');

test('AT1.1, AT7.1: the introduction matches the operations profile and links to the résumé and contact', () => {
  for (const part of [facts.name, facts.subline, facts.oneLine]) assert.ok(intro.includes(part), part);
  assert.strictEqual((html.match(/<h1/g) || []).length, 1);
  assert.strictEqual(text(hero.match(/<h1>.*?<\/h1>/)[0]).trim(), facts.headline);
  assert.ok(hero.includes('data-cv') && hero.includes('href="#contact"'));
  assert.ok(html.includes(facts.linkedin) && html.includes('mailto:' + facts.email));
  assert.ok(t.includes(facts.availability));
});

test('AT7.2: four outcomes link to evidence in the right section', () => {
  assert.equal(facts.proof.length, 4);
  for (const p of facts.proof) {
    const link = hero.split('href="' + p.href + '"')[1].split('</a>')[0];
    assert.equal(text('<a' + link).trim(), p.figure + ' ' + p.text);
    const item = html.split('id="' + p.href.slice(1) + '"')[1].split('</article>')[0];
    assert.ok(text(item).includes(p.figure), p.href);
  }
  for (const page of [text(read('projects/equity-research.html')), t])
    assert.ok(page.includes('101 logged live runs') && page.includes('22 companies'));
});

test('AT7.3: explore leads to founder work, with one primary action and a secondary résumé', () => {
  assert.equal((hero.match(/class="btn primary"/g) || []).length, 1);
  assert.ok(hero.includes('href="#founder" class="btn primary"'));
  assert.ok(hero.includes('aria-controls="nav"') && script.includes('aria-expanded'));
  assert.match(css, /nav a\{min-height:44px/);
});

test('AT7.4: eager, sized illustration and first screen under 300 KB, no external fonts', () => {
  const fs = require('node:fs'), path = require('node:path');
  const img = hero.match(/<img class="heroart"[^>]+>/)[0];
  assert.match(img, /src="assets\/rail-infrastructure.webp" width="1260" height="840" alt="[^"]{20,}"/);
  assert.ok(!hero.includes('loading="lazy"'));
  const first = ['index.html', 'assets/home.css', 'assets/home.js', 'assets/site.js', 'assets/photo-small.jpg',
    'assets/rail-infrastructure.webp', 'assets/favicon.svg', 'data/pitches.json', 'data/prices.json'];
  const total = first.reduce((sum, f) => sum + fs.statSync(path.join(__dirname, '..', f)).size, 0);
  assert.ok(total < 300 * 1024, total + ' bytes');
  assert.ok(!/@font-face|fonts\.googleapis|@keyframes|animation:/.test(css + html));
  assert.ok(!script.includes('document.write'));
});

test('AT7.7: navigation and in-page destinations work, including historic anchors', () => {
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const m of html.matchAll(/href="(?:index.html)?#([^"]+)"/g)) assert.ok(ids.includes(m[1]), m[1]);
  for (const id of ['work','background','weather','calls','contact','founder','education','smith-mba','sector'])
    assert.ok(ids.includes(id),id);
  for (const section of html.matchAll(/<section [^>]+aria-labelledby="([^"]+)"/g))
    assert.ok(html.includes('<h2 id="' + section[1] + '">'));
});

test('AT1.2: founder work and delivery precede independent AI work, then finance and contact', () => {
  const order = ['founder','experience','projects','finance','calls','weather','contact'].map(id => html.indexOf('id="' + id + '"'));
  assert.ok(order.every(n => n > 0));
  assert.deepStrictEqual([...order].sort((a,b) => a-b),order);
});

test('AI pricing example uses illustrative inputs and links to the working simulator', () => {
  assert.ok(t.includes('Illustrative assumptions') && t.includes('$1.35') && t.includes('18.26 months'));
  assert.ok(html.includes('data-limit="18"') && html.includes('data-limit="18.3"'));
  assert.ok(html.includes('href="https://ai-agent-pricing-roi-simulator.pages.dev/"'));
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
  const work = html.split('<dialog')[1].split('<h3>Independent projects')[0];
  const jobs = work.split('<h4>').slice(1).map(text);
  assert.strictEqual(jobs.length, facts.roles.length);
  for (const [i, role] of facts.roles.entries()) {
    for (const detail of [role.org, role.title, role.dates]) {
      assert.ok(jobs[i].includes(detail), role.org + ' — ' + detail);
    }
  }
  for (const e of facts.education) { assert.ok(t.includes(e.school)); assert.ok(t.includes(e.dates)); }
  const mba = text(html.split('id="smith-mba"')[1].split('</div>')[0]);
  const smith = facts.education.find(e => e.degree === 'MBA');
  assert.ok(mba.includes(smith.school) && mba.includes(smith.dates) && mba.includes('GPA 3.68'));
  assert.strictEqual(smith.activities.length, 2);
  for (const a of smith.activities) {
    for (const detail of [a.org, a.title, a.dates, a.label]) assert.ok(mba.includes(detail), detail);
  }
  assert.ok(!/Mayer Fund|Teaching Assistant/i.test(work), 'MBA activities belong under the degree');
  assert.ok(t.includes(facts.availability));
});

test('AT5.4: résumé opens in a printable dialog with a no-script fallback', () => {
  assert.ok(html.includes('<dialog id="' + facts.resume.slice(1) + '"'));
  assert.equal((html.match(/<button [^>]*data-cv/g) || []).length, 2);
  assert.ok(script.includes('cv.showModal()') && script.includes('window.print()'));
  assert.ok(html.includes('<noscript>') && css.includes('@media print'));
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
