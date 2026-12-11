// One small script for every page. It fills in prices, returns and the model
// panel from the files in data/. With JavaScript off, the pages still show
// every pitch, link and paragraph; only the live figures are missing.
(function () {
  'use strict';
  var inBrowser = typeof document !== 'undefined';
  // Pages in a sub-folder set data-base="../" on <html> so data files are found.
  var base = inBrowser ? (document.documentElement.getAttribute('data-base') || '') : '';
  var STALE_DAYS = 7;

  function getJSON(path) {
    return fetch(base + path, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(path + ' ' + r.status);
      return r.json();
    });
  }
  function money(n) { return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function pct(n) { return (n >= 0 ? '+' : '') + n.toFixed(1) + '%'; }
  function longDate(iso) {
    return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  }

  // Return since pitch, in percent. Entry at the pitch-date price, dividends
  // excluded. A SELL gains when the price falls. FedEx holders received one
  // FDXF share per two FDX shares in June 2026, so the like-for-like value is
  // FDX + 0.5 x FDXF against the pre-spin entry price.
  function pitchReturn(p, prices) {
    var live = prices[p.ticker];
    if (typeof live !== 'number' || !(live > 0)) return null;
    if (p.spinoff) {
      var spin = prices[p.spinoff.ticker];
      if (typeof spin !== 'number' || !(spin > 0)) return null;
      live = live + p.spinoff.ratio * spin;
    }
    var raw = (live - p.entryPrice) / p.entryPrice * 100;
    return { value: live, ret: p.call === 'SELL' ? -raw : raw };
  }
  function isStale(asOf, today) {
    var age = (today - new Date(asOf + 'T00:00:00Z')) / 86400000;
    return !(age <= STALE_DAYS);
  }

  function fillPrices(pitches, priceFile) {
    var stale = !priceFile || !priceFile.asOf || isStale(priceFile.asOf, new Date());
    var prices = priceFile && priceFile.prices ? priceFile.prices : {};
    var hits = 0, total = 0, counted = 0;
    pitches.forEach(function (p) {
      var r = stale ? null : pitchReturn(p, prices);
      document.querySelectorAll('[data-latest="' + p.ticker + '"]').forEach(function (el) {
        el.textContent = r ? money(r.value) : '—';
      });
      document.querySelectorAll('[data-return="' + p.ticker + '"]').forEach(function (el) {
        el.textContent = r ? pct(r.ret) : '—';
        el.className = 'num ' + (r ? (r.ret >= 0 ? 'pos' : 'neg') : '');
      });
      if (r) { counted++; total += r.ret; if (r.ret > 0) hits++; }
    });
    document.querySelectorAll('[data-asof]').forEach(function (el) {
      if (!priceFile || !priceFile.asOf) el.textContent = 'Prices unavailable right now.';
      else if (stale) el.textContent = 'Prices unavailable: last updated ' + longDate(priceFile.asOf) + '.';
      else el.textContent = 'Prices as of the close on ' + longDate(priceFile.asOf) + '.';
    });
    document.querySelectorAll('[data-summary="hit"]').forEach(function (el) {
      el.textContent = counted ? hits + ' of ' + counted : '—';
    });
    document.querySelectorAll('[data-summary="avg"]').forEach(function (el) {
      el.textContent = counted ? pct(total / counted) : '—';
    });
  }

  // Revenue chart: one bar per year, forecast years in a lighter fill.
  function revenueChart(model) {
    var rows = model.revenue, W = 640, H = 220, padL = 8, padB = 24, padT = 18;
    var max = Math.max.apply(null, rows.map(function (r) { return r.value; }));
    var bw = (W - padL * 2) / rows.length;
    var bars = rows.map(function (r, i) {
      var h = (H - padB - padT) * r.value / max, x = padL + i * bw + 4, y = H - padB - h;
      var label = (r.value / 1000).toFixed(1);
      return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (bw - 8).toFixed(1) + '" height="' + h.toFixed(1) +
        '" rx="2" fill="' + (r.forecast ? '#c9b26a' : '#14213d') + '"></rect>' +
        '<text x="' + (x + (bw - 8) / 2).toFixed(1) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="middle">' + label + '</text>' +
        '<text x="' + (x + (bw - 8) / 2).toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle">' + r.year + (r.forecast ? 'E' : '') + '</text>';
    }).join('');
    var first = rows[0], last = rows[rows.length - 1];
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Revenue by year, ' + first.year + ' to ' + last.year +
      ', in billions of dollars. ' + first.year + ': ' + (first.value / 1000).toFixed(1) + '. ' + last.year + ' forecast: ' +
      (last.value / 1000).toFixed(1) + '.">' + bars + '</svg>';
  }

  function fillModel(ticker, models) {
    var m = models.models[ticker], el = document.querySelector('[data-model]');
    if (!m || !el) return;
    var set = function (key, text) {
      var t = el.querySelector('[data-m="' + key + '"]'); if (t) t.textContent = text;
    };
    set('valuePerShare', money(m.valuePerShare));
    set('value12Month', money(m.value12Month));
    set('priceInModel', money(m.priceInModel));
    set('costOfEquity', (m.costOfEquity * 100).toFixed(2) + '%');
    set('terminalGrowth', (m.terminalGrowth * 100).toFixed(1) + '%');
    set('valuationDate', longDate(m.valuationDate));
    set('fiscalNote', m.fiscalNote);
    var chart = el.querySelector('[data-m="chart"]');
    if (chart) chart.innerHTML = revenueChart(m);
  }

  function run() {
    var needPrices = document.querySelector('[data-return],[data-asof]');
    var modelEl = document.querySelector('[data-model]');
    if (needPrices) {
      getJSON('data/pitches.json').then(function (pf) {
        return getJSON('data/prices.json').then(
          function (prices) { fillPrices(pf.pitches, prices); },
          function () { fillPrices(pf.pitches, null); });
      }).catch(function () { /* the page keeps its dashes */ });
    }
    if (modelEl) {
      getJSON('data/models.json').then(function (models) {
        fillModel(modelEl.getAttribute('data-model'), models);
      }).catch(function () {
        var c = modelEl.querySelector('[data-m="chart"]');
        if (c) c.textContent = 'The model figures did not load. The workbook download below has them.';
      });
    }
  }

  // Exposed so the tests can check the maths without a browser.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { pitchReturn: pitchReturn, isStale: isStale, pct: pct, money: money };
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else { run(); }
})();
