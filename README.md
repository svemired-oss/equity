# Sravan Vemireddy: portfolio site

Live at https://svemired-oss.github.io/equity/ . Plain HTML, CSS and JavaScript. There is no build step: edit a file, push to `main`, and GitHub Pages publishes it.

## What is where

| Path | What it is |
|---|---|
| `index.html` | Portfolio and printable résumé |
| `assets/home.css`, `assets/home.js` | Responsive homepage, résumé dialog and pricing example |
| `pitches/` | One page per stock pitch |
| `projects/` | The two case studies |
| `assets/site.css`, `assets/site.js` | Research page styling and shared price logic |
| `data/facts.json` | Titles, dates and numbers that must match the resume and LinkedIn |
| `data/pitches.json` | The four pitches: call, entry date and price (the fund's purchase for a buy), target |
| `data/models.json` | Figures read from the Excel workbooks. Written by a script; do not edit by hand |
| `data/prices.json` | Latest closing prices, refreshed once per trading day by GitHub Actions |
| `tools/`, `tests/` | The scripts and the checks |

## Common jobs

**Update the resume.** Edit the résumé dialog in `index.html` and check the print layout. The original PDF remains available at its existing path for old links.

**Change a fact** (a title, a date, the GPA). Change it in `data/facts.json` first, then in `index.html`. The tests fail if the two disagree.

**Edit a pitch.** Change the wording in its page under `pitches/`. If the price or target changes, also change `data/pitches.json` and the matching row in `index.html`.

**Replace a workbook.** Before saving, type the valuation date into `Cover!E11` and `DCF!G3` as a plain date. Do not use `=TODAY()`: it makes Excel revalue the model every day, so the page would stop matching the file (a test checks this). Save the new `.xlsx` over the old one, then run `python tools/extract_models.py`. Update the four figures in the pitch page's "Model at a glance" panel (the tests tell you which ones no longer match).

**Add a pitch.** Add an entry to `data/pitches.json`, add its cells to `tools/extract_models.py`, copy a page in `pitches/`, add a row on the home page, and add the page to the list in `tests/helpers.js`.

## Prices

`.github/workflows/prices.yml` runs after the U.S. close on weekdays and saves prices to `data/prices.json`. It needs one repository secret named `FINNHUB_KEY` (Settings > Secrets and variables > Actions). The key is never in the site's files. If the workflow stops, pages show "Prices unavailable" once the file is more than 7 days old; you can also start it by hand from the Actions tab.

## Run it on your computer

```
python -m http.server 8000      # then open http://localhost:8000
node --test                     # run all checks (Node 20 or later, nothing to install)
pip install openpyxl            # once, for the workbook script
python tools/extract_models.py --check
```

## How this was built

With the AI Build Playbook. The spec, task list and progress log are kept outside this public repository.

Not investment advice. Stock-pitch returns shown on the site are hypothetical.
