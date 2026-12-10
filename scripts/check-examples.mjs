import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const root = fileURLToPath(new URL('../', import.meta.url));
const { version } = JSON.parse(await readFile(path.join(root, '.claude-plugin/plugin.json'), 'utf8'));
const versionPattern = new RegExp('Finance Canvas v' + version.replaceAll('.', '\\.'));
// Needs playwright-core (npm i -D playwright-core) or FINANCE_CANVAS_PLAYWRIGHT=/path/to/playwright-core/index.mjs
const playwrightPath = process.env.FINANCE_CANVAS_PLAYWRIGHT;
const chromePath = process.env.FINANCE_CANVAS_CHROME ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const { chromium } = await import(playwrightPath ? pathToFileURL(playwrightPath).href : 'playwright-core');
const withScreenshots = process.argv.includes('--screenshots');
const noFont = process.argv.includes('--no-font');
const scratch = await mkdtemp(path.join(os.tmpdir(), 'finance-canvas-check-'));
const exampleDir = noFont ? scratch : path.join(root, 'examples');
const builder = path.join(root, 'skills/finance-canvas/scripts/build_canvas.py');
const specs = new Map();
const svgProblems = [];
const files = (await readdir(path.join(root, 'examples'))).filter((f) => f.endsWith('.html')).sort();
assert.equal(files.length, 9, 'expected nine examples');
const start = '/* ============================== SPEC: replace this object ============================== */';
const end = '/* ============================ end of SPEC; engine below ============================ */';
const template = await readFile(path.join(root, 'skills/finance-canvas/assets/template.html'), 'utf8');
const fontMarker = /<!-- FONT-START -->[\s\S]*<!-- FONT-END -->\s*$/u;
const sansFont = template.replace(fontMarker, '').trimEnd() + '\n';
const embedded = template.match(/data:font\/woff2;base64,([A-Za-z0-9+/=]+)/);
assert.ok(embedded && embedded[1].length <= 45_000, 'embedded font exceeds 45 KB');
const browserTemplate = noFont ? sansFont : template;
const makeCanvas = async (name, specContent, withoutFont = noFont) => {
  const specPath = path.join(scratch, name + '.js'), output = path.join(scratch, name + '.html');
  await writeFile(specPath, specContent);
  execFileSync('python3', [builder, specPath, output, ...(withoutFont ? ['--no-font'] : [])]);
  return readFile(output, 'utf8');
};
await makeCanvas('template-default', template.split(start)[1].split(end)[0]);

for (const file of files) {
  const markup = await readFile(path.join(root, 'examples', file), 'utf8');
  const specContent = markup.split(start)[1].split(end)[0];
  const built = await makeCanvas(file.replace('.html', ''), specContent);
  assert.equal(built, noFont ? markup.replace(fontMarker, '').trimEnd() + '\n' : markup, file + ' failed the builder round trip');
  const spec = vm.runInNewContext(specContent + '\nSPEC');
  assert.match(spec.eyebrow, /example data/i);
  specs.set(file, spec);
}
const calculate = (file, values = {}) => {
  const s = specs.get(file);
  return s.compute({ ...Object.fromEntries(s.inputs.map((i) => [i.key, i.value])), _picks: {}, _weights: {}, ...values });
};
const close = (a, b) => assert.ok(Math.abs(a - b) < .01, `${a} differs from ${b}`);
const goalRate = 8 / 1200;
close(calculate('goal.html').end.low, 200000 * (1 + goalRate) ** 84 + 20000 * ((1 + goalRate) ** 84 - 1) / goalRate);
const loanRate = 8.5 / 1200;
close(calculate('loan.html').emi, 4800000 * loanRate * (1 + loanRate) ** 240 / ((1 + loanRate) ** 240 - 1));
close(calculate('loan.html', { rate: 0 }).emi, 4800000 / 240);
const tax = calculate('tax-regime.html');
close(tax.oldTax, (12500 + 100000 + 156000) * 1.04);
close(tax.newTax, (20000 + 40000 + 60000 + 25000) * 1.04);
assert.deepEqual(Array.from(tax.oldSteps, (s) => s.label), ['Salary', 'Standard deduction', 'Other deductions', 'Taxable income', 'Tax incl. cess']);
assert.deepEqual(Array.from(tax.newSteps, (s) => s.label), ['Salary', 'Standard deduction', 'Taxable income', 'Tax incl. cess']);
close(tax.slabs.reduce((sum, slab) => sum + slab.a, 0), tax.oldTax);
close(tax.slabs.reduce((sum, slab) => sum + slab.b, 0), tax.newTax);
const audit = calculate('audit.html');
assert.equal(audit.score, 72);
assert.equal(audit.fixCount, 3);
assert.equal(audit.checks.length, 7);
console.log('Maths: goal projection, loan EMI and FY 2026–27 tax agree with hand calculations.');

const browser = await chromium.launch({ executablePath: chromePath, headless: true });
const errors = [];
let checked = 0;
if (withScreenshots) await mkdir(path.join(root, 'docs'), { recursive: true });
const screenshots = new Set(['goal.html', 'loan.html', 'budget.html', 'tax-regime.html']);
const reviewShots = new Map([
  ['tax-regime.html/regimes', 'tax-regime-regimes-light.png'],
  ['tax-regime.html/break-even', 'tax-regime-break-even-light.png'],
  ['tax-regime.html/slabs', 'tax-regime-slabs-light.png'],
  ['tax-regime.html/table', 'tax-regime-table-light.png'],
  ['retirement.html/needs', 'retirement-yearly-need-light.png'],
  ['picks.html/map', 'picks-map-light.png']
]);
const pageErrors = (page) => {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', (r) => { if (/^https?:/.test(r.url())) errors.push('External request: ' + r.url()); });
};
const exampleUrl = (name) => pathToFileURL(path.join(exampleDir, name)).href;
const open = async (page, name) => {
  await page.goto(exampleUrl(name));
  await page.locator('.hero .big').waitFor();
  await page.evaluate(() => document.fonts.ready);
  const font = await page.evaluate(() => ({
    ready: document.fonts.check('600 16px Inter', '₹'),
    embedded: [...document.fonts].some((face) => face.family.replace(/"/g, '') === 'Inter' && face.status === 'loaded')
  }));
  assert.equal(font.ready, true);
  assert.equal(font.embedded, !noFont, name + ' font mode');
};
const shapes = async (page, test) => {
  const problems = await page.evaluate(() => {
    const problems = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) problems.push('page scrolls horizontally');
    for (const table of document.querySelectorAll('.tablebox')) {
      if (!table.getClientRects().length) continue;
      if (table.scrollWidth > table.clientWidth + 1 && !['auto', 'scroll'].includes(getComputedStyle(table).overflowX)) problems.push('wide table lacks internal scrolling');
      for (const cell of table.querySelectorAll('th, td')) {
        if (getComputedStyle(cell).whiteSpace !== 'nowrap') problems.push('table cell can wrap');
      }
      if (getComputedStyle(table.querySelector('tr > :first-child')).position !== 'sticky') problems.push('first table column is not sticky');
    }
    const charts = [...document.querySelectorAll('#viewbox .chartbox svg')].filter((s) => s.getBoundingClientRect().width > 0);
    for (const svg of charts) {
      const bounds = svg.getBoundingClientRect();
      const minHeight = svg.closest('.compact') ? 160 : 220;
      if (bounds.height < minHeight) problems.push(`chart shorter than ${minHeight}px`);
      if (svg.getAttribute('role') !== 'img' || !svg.getAttribute('aria-label')) problems.push('chart missing an accessible summary');
      const labels = [...svg.querySelectorAll('text')].map((e) => ({ e, b: e.getBoundingClientRect() }));
      const geometry = [...svg.querySelectorAll('path, rect, circle, ellipse, polygon')].flatMap((shape) => {
        const style = getComputedStyle(shape), matrix = shape.getScreenCTM();
        if (['none', 'transparent', 'rgba(0, 0, 0, 0)'].includes(style.fill) ||
            Number(style.fillOpacity) === 0 || Number(style.opacity) === 0 || !matrix) return [];
        const box = shape.getBoundingClientRect();
        return box.width && box.height ? [{ shape, box, inverse: matrix.inverse() }] : [];
      });
      for (const [i, a] of labels.entries()) {
        if (a.e.classList.contains('line-end') && /…/.test(a.e.textContent)) problems.push('line end label was truncated');
        for (const { shape, box, inverse } of geometry) {
          const owner = a.e.dataset.markOwner;
          if (owner != null && owner === shape.closest('[data-hit]')?.dataset.hit) continue;
          const left = Math.max(a.b.left, box.left), top = Math.max(a.b.top, box.top);
          const width = Math.min(a.b.right, box.right) - left, height = Math.min(a.b.bottom, box.bottom) - top;
          const fraction = width * height / (a.b.width * a.b.height);
          if (width <= 0 || height <= 0 || fraction <= .30) continue;
          let filled = 0;
          for (let y = 0; y < 10; y++) {
            for (let x = 0; x < 10; x++) {
              const sample = new DOMPoint(left + (x + .5) * width / 10, top + (y + .5) * height / 10);
              if (shape.isPointInFill(sample.matrixTransform(inverse))) filled++;
            }
          }
          if (fraction * filled / 100 > .30) problems.push(`text "${a.e.textContent}" overlaps a filled mark by ${Math.round(fraction * filled)}%`);
        }
        for (const b of labels.slice(i + 1)) {
          if (a.b.right > b.b.left + .5 && a.b.left < b.b.right - .5 && a.b.bottom > b.b.top + .5 && a.b.top < b.b.bottom - .5) {
            problems.push(`labels overlap: "${a.e.textContent}" and "${b.e.textContent}"`);
          }
        }
      }
    }
    const tables = document.querySelectorAll('.chart-tables table').length;
    if (charts.length && tables !== charts.length) problems.push('each chart needs a data table');
    return problems;
  });
  svgProblems.push(...problems.map((p) => test + ': ' + p));
};

try {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({ viewport, colorScheme, reducedMotion: 'reduce', deviceScaleFactor: 1 });
      pageErrors(page);
      for (const file of files) {
        await open(page, file);
        const buttons = page.locator('[data-view]');
        const ids = await buttons.evaluateAll((els) => els.map((b) => b.dataset.view));
        for (const [i, id] of ids.entries()) {
          const button = buttons.nth(i);
          await button.click();
          await shapes(page, `${file}/${id}/${viewport.width}/${colorScheme}`);
          for (const table of await page.locator('.chart-tables details').all()) {
            await table.locator('summary').click();
            await shapes(page, `${file}/${id}/table/${viewport.width}/${colorScheme}`);
            await table.locator('summary').click();
          }
          if (file === 'retirement.html' && id === 'needs') {
            const ticks = await page.locator('.axis-x').evaluateAll((labels) => labels.map((label) => ({
              age: Number(label.textContent), x: label.getBoundingClientRect().x + label.getBoundingClientRect().width / 2
            })));
            assert.ok(ticks.length >= 3 && ticks.every((tick, n) => tick.age >= 60 && (n === 0 || tick.x - ticks[n - 1].x >= 55.9)), JSON.stringify(ticks));
          }
          if (file === 'retirement.html' && id === 'scenarios') {
            assert.ok(await page.locator('svg text').filter({ hasText: /^100\+$/ }).count() > 0);
            assert.match(await page.locator('.chart-tables table').textContent(), /100\+/);
          }
          if (file === 'tax-regime.html' && id === 'regimes') {
            assert.equal(await page.locator('svg text.direct').filter({ hasText: /^Tax \+ cess$/ }).count(), 2);
          }
          if (file === 'tax-regime.html' && id === 'table' && viewport.width === 390) {
            const box = page.locator('.chart-tables .tablebox');
            const result = await box.evaluate((el) => {
              const first = el.querySelector('tbody th');
              const left = first.getBoundingClientRect().left;
              el.scrollLeft = el.scrollWidth;
              const data = { scroll: el.scrollLeft, pinned: Math.abs(first.getBoundingClientRect().left - left) <= 1 };
              el.scrollLeft = 0;
              return data;
            });
            assert.ok(result.scroll > 0 && result.pinned, JSON.stringify(result));
            assert.equal(await page.locator('[data-transpose]').count(), 0, 'transpose would make this table wider');
          }
          const shot = reviewShots.get(file + '/' + id);
          if (shot && viewport.width === 390 && colorScheme === 'light' && withScreenshots && !noFont) {
            await page.evaluate(() => window.scrollTo(0, 0));
            await page.screenshot({ path: path.join(root, 'docs', shot), fullPage: true });
          }
          if (i === 0 && viewport.width === 390 && withScreenshots && !noFont && screenshots.has(file)) {
            await page.evaluate(() => window.scrollTo(0, 0));
            await page.screenshot({ path: path.join(root, 'docs', file.replace('.html', `-${colorScheme}.png`)) });
          }
          checked++;
        }
      }
      await page.close();
    }
  }
  assert.deepEqual(svgProblems, []);
  console.log(`Layouts: ${checked} views checked at 390×844 and 1280×900, light and dark, including SVG label/mark overlap, data tables, retirement age ticks and capped values.`);

  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  pageErrors(page);
  page.setDefaultTimeout(7000);
  const choose = (view) => page.locator(`[data-view="${view}"]`).click();
  const tip = () => page.locator('.tip:visible').first();
  await open(page, 'goal.html');
  const chart = page.locator('.chartbox').first();
  const bounds = await chart.boundingBox();
  const x = bounds.x + 85, y = bounds.y + 90;
  await page.mouse.move(x, y);
  await page.mouse.down();
  const before = await tip().textContent();
  await page.mouse.move(x + 210, y, { steps: 6 });
  assert.notEqual(await tip().textContent(), before, 'drag moves the crosshair');
  await page.mouse.up();
  await chart.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const previous = await tip().textContent();
  await page.keyboard.press('ArrowLeft');
  assert.notEqual(await tip().textContent(), previous, 'left arrow moves the crosshair');
  await page.keyboard.press('ArrowRight');
  assert.equal(await tip().textContent(), previous, 'right arrow moves the crosshair back');

  const ref = page.locator('[data-handle=ref]').first();
  const refBounds = await ref.boundingBox();
  const beforeGoal = await page.locator('[data-input=target]').inputValue();
  await page.mouse.move(refBounds.x + 100, refBounds.y + refBounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(refBounds.x + 100, refBounds.y + refBounds.height / 2 + 30, { steps: 5 });
  await page.mouse.up();
  assert.notEqual(await page.locator('[data-input=target]').inputValue(), beforeGoal, 'target line drag');
  const endHandle = await page.locator('[data-handle=x]').boundingBox();
  const beforeYears = await page.locator('[data-input=years]').inputValue();
  await page.mouse.move(endHandle.x + endHandle.width / 2, endHandle.y + endHandle.height / 2);
  await page.mouse.down();
  await page.mouse.move(endHandle.x + endHandle.width / 2 + 80, endHandle.y + endHandle.height / 2, { steps: 6 });
  await page.mouse.up();
  assert.notEqual(await page.locator('[data-input=years]').inputValue(), beforeYears, 'horizon handle drag');

  await choose('what-if');
  const previousHero = await page.locator('.hero').textContent();
  const heatCell = page.locator('.chartbox [data-action]').first();
  await heatCell.click();
  assert.equal(await page.locator('#lever').inputValue(), '12000');
  assert.match(await page.locator('[data-input=years]').inputValue(), /^5 /);
  assert.notEqual(await page.locator('.hero').textContent(), previousHero);
  assert.match(await page.locator('#toast').textContent(), /Set monthly saving ₹12k · 5 yrs/);
  assert.equal(await page.locator('.current-cell').count(), 1);

  await choose('projection');
  await page.locator('#pin').click();
  assert.match(await page.locator('#pin').textContent(), /Clear pinned plan/i);
  await page.locator('#lever').focus();
  const priorAmount = await page.locator('#lever').inputValue();
  await page.keyboard.press('ArrowRight');
  assert.notEqual(await page.locator('#lever').inputValue(), priorAmount);
  await page.locator('[data-card]').first().click();
  assert.match(await page.locator('#pin').textContent(), /Clear before/i);
  assert.match(await page.locator('#caption').textContent(), /Dashed: before/);

  await open(page, 'loan.html');
  const loanChart = page.locator('.chartbox').last();
  await loanChart.focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.scrub').count(), 2);
  const shared = await page.locator('.scrub').evaluateAll((els) => els.map((line) => line.getAttribute('x1')));
  assert.equal(shared[0], shared[1], 'small multiples use one x position');
  assert.match(await tip().textContent(), /Principal.*Interest.*Balance/);

  const touch = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  pageErrors(touch);
  await open(touch, 'budget.html');
  const node = touch.locator('.mark[aria-label^="Take-home"]').first();
  await node.tap();
  assert.match(await touch.locator('.tip:visible').textContent(), /Take-home/);
  await open(touch, 'picks.html');
  await touch.locator('[data-view=allocation]').tap();
  const arc = touch.locator('.mark[aria-label*="allocation"]').first();
  const a = await arc.locator('path').first().evaluate((el) => {
    el.scrollIntoView({ block: 'center' });
    const { x, y } = el.getPointAtLength(el.getTotalLength() / 2);
    return new DOMPoint(x, y).matrixTransform(el.getScreenCTM()).toJSON();
  });
  await touch.touchscreen.tap(a.x, a.y);
  assert.match(await touch.locator('.tip:visible').textContent(), /allocation/);
  await open(touch, 'goal.html');
  const touchChart = touch.locator('.chartbox').first();
  await touchChart.scrollIntoViewIfNeeded();
  const touchBounds = await touchChart.boundingBox();
  const session = await touch.context().newCDPSession(touch);
  const at = (offset) => [{ x: touchBounds.x + offset, y: touchBounds.y + 90 }];
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(70) });
  const touchTip = touch.locator('.tip:visible');
  const touchBefore = await touchTip.textContent();
  await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(185) });
  assert.notEqual(await touchTip.textContent(), touchBefore, 'touch drag moves the crosshair');
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await session.detach();
  await touch.locator('[data-view=what-if]').tap();
  await touch.locator('.chartbox [data-action]').first().tap();
  assert.equal(await touch.locator('#lever').inputValue(), '12000');
  await touch.close();

  await open(page, 'picks.html');
  const split = page.locator('[data-h="0"]');
  const moveSplit = await split.boundingBox();
  await page.mouse.move(moveSplit.x + moveSplit.width / 2, moveSplit.y + moveSplit.height / 2);
  await page.mouse.down();
  await page.mouse.move(moveSplit.x + moveSplit.width / 2 + 32, moveSplit.y + moveSplit.height / 2, { steps: 4 });
  await page.mouse.up();
  assert.notEqual(await split.getAttribute('aria-valuenow'), '50');
  const unpicked = page.locator('.mark[aria-label*="Tap to add"]').first();
  const markLabel = (await unpicked.getAttribute('aria-label')).split('.')[0];
  await unpicked.click();
  assert.match(await page.locator('#toast').textContent(), new RegExp('Added ' + markLabel));

  const templateUrl = pathToFileURL(path.join(scratch, 'template-default.html'));
  await page.goto(templateUrl.href);
  await page.locator('.hero .missing').waitFor();
  await page.locator('#lever').focus();
  await page.keyboard.press('ArrowRight');
  await page.locator('.hero .big').waitFor();

  const legacySpec = `const SPEC = {
    title: 'Legacy chart', inputs: [],
    compute: () => ({ bars: [{label:'Alpha', a: 1000}, {label:'Beta', a: -100}] }),
    chart: { kind:'bars', unit:'money', bars:[{key:'a',label:'Amount'}] },
    hero: () => ({big:'Legacy result'})
  };`;
  await page.goto('about:blank');
  await page.setContent(browserTemplate.replace(/const SPEC = \{[\s\S]*?(?=\/\* ============================ end of SPEC)/, legacySpec + '\n'));
  await page.locator('svg[aria-label]').waitFor();
  await choose('table');
  assert.match(await page.locator('table').textContent(), /Alpha.*Beta/);
  const dateSpec = `const SPEC = {
    title: 'Fixed deposits', inputs: [],
    compute: () => ({
      events: [{ x:'2027-03-15', label:'First maturity', amount: 105000 }, { x:'2027-03-15', label:'Same day', amount: 110000 }, { x:'2028-08-12', label:'Last maturity', amount: 280000 }],
      progress: { label: 'FDs', value: 495000, target: 600000 },
      flow: { nodes: [{ id: 'source', label: 'Income' }, ...Array.from({length: 16}, (_, i) => ({id: 'n' + i, label: 'Category ' + i}))],
        links: Array.from({length:16}, (_, i) => ({from: 'source', to: 'n' + i, value: i + 1})) }
    }),
    charts: [{id:'ladder', title:'Ladder', kind:'timeline'}, {id:'runway', title:'Runway', kind:'progress', unit:'money'},
      {id:'flows', title:'Flows', kind:'sankey', from:'flow'}],
    hero: () => ({big:'Deposit maturities'})
  };`;
  await page.goto('about:blank');
  await page.setContent(browserTemplate.replace(/const SPEC = \{[\s\S]*?(?=\/\* ============================ end of SPEC)/, dateSpec + '\n'));
  await page.locator('svg[aria-label]').waitFor();
  assert.match(await page.locator('table').textContent(), /2027-03-15.*Same day.*2028-08-12/);
  await shapes(page, 'timeline edge cases');
  await choose('runway');
  assert.match(await page.locator('.chartbox svg').getAttribute('aria-label'), /FDs/);
  await choose('flows');
  assert.ok(await page.locator('.mark').count() <= 14);
  assert.match(await page.locator('table').textContent(), /Other/);
  await shapes(page, 'folded Sankey');
  const metricSpec = "const SPEC = { title: 'Metric only', inputs: [], compute: () => ({}), hero: () => ({big:'Metric'}) };";
  await page.goto('about:blank');
  await page.setContent(browserTemplate.replace(/const SPEC = \{[\s\S]*?(?=\/\* ============================ end of SPEC)/, metricSpec + '\n'));
  await page.locator('.hero .big').waitFor();
  assert.equal(await page.locator('.chartbox svg').count(), 0);
  assert.deepEqual(svgProblems, []);
  await page.close();
  const narrow = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  pageErrors(narrow);
  const stackSpec = `const SPEC = {
    title: 'Wide data', inputs: [], hero: () => ({big:'Wide data'}),
    compute: () => ({ bars: [{ x:0, label:'North', a:100, b:80, c:60, d:40, e:20, f:-10 }, { x:1, label:'South', a:10, b:8, c:6, d:4, e:2, f:-1 }] }),
    charts: [
      { id:'bars', title:'Bars', kind:'bars', stack:true, bars: ['a','b','c','d','e','f'].map((key) => ({ key, label: key.toUpperCase() })) },
      { id:'area', title:'Area', kind:'area', from:'bars', areas: ['a','b','c','d','e','f'].map((key) => ({ key, label: key.toUpperCase() })) }
    ]
  };`;
  await narrow.setContent(browserTemplate.replace(/const SPEC = \{[\s\S]*?(?=\/\* ============================ end of SPEC)/, stackSpec + '\n'));
  await narrow.locator('svg[aria-label]').waitFor();
  assert.equal(await narrow.locator('.chart-stage .legend > span').count(), 5);
  assert.match(await narrow.locator('.chart-stage .legend').textContent(), /Other/);
  assert.equal(await narrow.locator('[data-hit][aria-label*="Other"]').count(), 4, 'Other preserves both sides of a signed stack');
  await narrow.locator('[data-view=table]').click();
  const transpose = narrow.locator('[data-transpose]');
  await transpose.click();
  assert.equal(await transpose.getAttribute('aria-pressed'), 'true');
  assert.equal(await narrow.locator('table thead th').count(), 3);
  assert.match(await narrow.locator('table thead').textContent(), /MeasureNorthSouth/);
  await transpose.click();
  assert.equal(await narrow.locator('table thead th').count(), 7);
  await narrow.locator('[data-view=area]').click();
  assert.equal(await narrow.locator('.chart-stage .legend > span').count(), 5);
  assert.match(await narrow.locator('.chart-stage .legend').textContent(), /Other/);
  await narrow.close();
  // Check a representative report in both modes and produce the requested PDFs.
  for (const name of ['goal.html', 'picks.html', 'audit.html']) {
    const pdf = await browser.newPage({ viewport: { width: 688, height: 900 }, colorScheme: 'dark', reducedMotion: 'reduce' });
    pageErrors(pdf);
    await open(pdf, name);
    await pdf.locator('[data-canvas-action=share]').click();
    await pdf.locator('#hide-amounts').check();
    await pdf.emulateMedia({ media: 'print' });
    const stack = pdf.locator('#print-report');
    await stack.locator('[data-report-view=inputs]').waitFor();
    assert.doesNotMatch(await stack.textContent(), /₹\s*\d/u, name + ' printed a private amount');
    assert.match(await stack.textContent(), /₹ •••/u);
    assert.doesNotMatch(await stack.innerHTML(), /₹\s*\d/u, name + ' printed a private tooltip or attribute');
    const spec = specs.get(name);
    for (const view of spec.charts) assert.equal(await stack.locator(`[data-report-view="${view.id}"]`).count(), 1);
    if (spec.views?.includes('list')) assert.equal(await stack.locator('[data-report-view=list]').count(), 1);
    assert.equal(await stack.locator('[data-report-view=table]').count(), 1);
    assert.equal(await pdf.locator('button:visible, input:visible').count(), 0);
    for (const chart of await stack.locator('.chart-stage').all()) {
      const geometry = await chart.evaluate((el) => ({
        breakInside: getComputedStyle(el).breakInside, height: el.getBoundingClientRect().height
      }));
      assert.ok(geometry.breakInside === 'avoid' && geometry.height < 970, JSON.stringify(geometry));
    }
    await pdf.emulateMedia({ media: 'screen' });
    await pdf.locator('#hide-amounts').uncheck();
    await pdf.locator('[data-sheet-action=close]').click();
    await pdf.emulateMedia({ media: 'print' });
    await pdf.waitForFunction(() => /₹\s*\d/u.test(document.querySelector('#print-report')?.textContent ?? ''));
    assert.match(await stack.textContent(), /₹\s*\d/u);
    const artifact = await pdf.pdf({
      ...(withScreenshots && !noFont ? { path: path.join(root, 'docs', name.replace('.html', '-report.pdf')) } : {}),
      preferCSSPageSize: true, printBackground: true
    });
    const pdfString = artifact.toString('latin1');
    assert.ok(pdfString.startsWith('%PDF-'));
    assert.ok((pdfString.match(/\/Type\s*\/Page\b/g) || []).length >= spec.charts.length);
    await pdf.close();
  }

  // Opaque artifact sandbox. Block every effect and make the manual fallback observable.
  const fenced = await browser.newPage({ viewport: { width: 390, height: 844 } });
  pageErrors(fenced);
  await fenced.addInitScript(() => {
    if (window.top === window) return;
    const blocked = () => Promise.reject(new Error('Blocked by the sandbox harness'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: blocked }, configurable: true });
    Object.defineProperty(navigator, 'share', { value: blocked, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
    window.openai = { sendFollowUpMessage: blocked };
    window.print = () => { throw new Error('Blocked by the sandbox harness'); };
  });
  const frame = fenced.frameLocator('iframe');
  const manual = async (regexp) => {
    const input = frame.locator('dialog textarea[readonly]');
    await input.waitFor();
    const value = await input.inputValue();
    if (regexp) assert.match(value, regexp);
    const selectedLength = await input.evaluate((area) => area.selectionEnd - area.selectionStart);
    assert.equal(selectedLength, value.length, 'manual fallback should select all text');
    return value;
  };
  for (const file of files) {
    await fenced.goto('about:blank');
    await fenced.setContent('<iframe title="Sandboxed canvas" sandbox="allow-scripts" style="width:375px;height:810px;border:0"></iframe>');
    await fenced.locator('iframe').evaluate((el, html) => { el.srcdoc = html; }, await readFile(path.join(exampleDir, file), 'utf8'));
    await frame.locator('[data-canvas-action=audit]').click();
    assert.match(await frame.locator('dialog h2').textContent(), /Start your audit/);
    assert.match(await frame.locator('textarea').inputValue(), /Ask before reading any statements/);
    await frame.locator('textarea').fill('Audit test. Account number 1234-5678-9012 and PAN ABCDE1234F.');
    await frame.locator('[data-sheet-action=copy-audit]').click();
    const audit = await manual(/identifier omitted/);
    assert.doesNotMatch(audit, /1234-5678-9012|ABCDE1234F/);
    await frame.locator('[data-sheet-action=back-audit]').click();
    await frame.locator('[data-sheet-action=send-audit]').click();
    await manual(/Audit test/);
    await frame.locator('[data-sheet-action=close]').click();
    await frame.locator('[data-canvas-action=share]').click();
    assert.match(await frame.locator('dialog h2').textContent(), /Share report/);
    await frame.locator('#hide-amounts').check();
    await frame.locator('[data-sheet-action=copy-report]').click();
    const summary = await manual(versionPattern);
    assert.doesNotMatch(summary, /₹\s*\d/u);
    assert.match(summary, /₹ •••/u);
    await frame.locator('[data-sheet-action=back-share]').click();
    await frame.locator('[data-sheet-action=print]').click();
    assert.match(await frame.locator('dialog h2').textContent(), /Printing is blocked/);
    await manual(versionPattern);
    await frame.locator('[data-sheet-action=download]').click();
    const redacted = await manual(/<!doctype html>/i);
    assert.doesNotMatch(redacted, /₹\s*\d|const SPEC|snapshot-state/u);
    await frame.locator('[data-sheet-action=back-share]').click();
    await frame.locator('[data-sheet-action=share-native]').click();
    await manual(versionPattern);
    await frame.locator('[data-sheet-action=back-share]').click();
    await frame.locator('#hide-amounts').uncheck();
    await frame.locator('[data-sheet-action=download]').click();
    await manual(/snapshot-state/);
  }
  await fenced.close();

  const snapshotPage = await browser.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  pageErrors(snapshotPage);
  const saveSnapshot = async (slug) => {
    await snapshotPage.locator('[data-canvas-action=share]').click();
    const [download] = await Promise.all([
      snapshotPage.waitForEvent('download'), snapshotPage.locator('[data-sheet-action=download]').click()
    ]);
    assert.match(download.suggestedFilename(), /^finance-canvas-.+-2026-12-04\.html$/);
    const output = path.join(scratch, slug + '.html');
    await download.saveAs(output);
    await snapshotPage.goto(pathToFileURL(output).href);
    await snapshotPage.locator('#hero .big').waitFor();
    return JSON.parse(await snapshotPage.locator('#snapshot-state').textContent());
  };
  await open(snapshotPage, 'picks.html');
  await snapshotPage.locator('#lever').focus();
  await snapshotPage.keyboard.press('ArrowRight');
  await snapshotPage.locator('[data-preset=split][data-n="2"]').click();
  await snapshotPage.locator('[data-view=list]').click();
  const add = snapshotPage.getByRole('button', { name: 'Add', exact: true }).first();
  const added = await add.getAttribute('data-p');
  await add.click();
  await snapshotPage.locator(`[data-w="${added}"]`).click();
  await snapshotPage.locator('[data-view=allocation]').click();
  const allocation = await snapshotPage.locator('.donut-legend').textContent();
  const saved = await saveSnapshot('picks-snapshot');
  assert.equal(saved.v.amount, 1025000);
  assert.deepEqual(saved.v.split, [25, 45, 30]);
  assert.equal(saved.picks[added], true);
  assert.equal(saved.weights[added], 2);
  assert.equal(saved.view, 'allocation');
  assert.equal(await snapshotPage.locator('[data-view=allocation]').getAttribute('aria-pressed'), 'true');
  assert.equal(await snapshotPage.locator('.donut-legend').textContent(), allocation);
  await open(snapshotPage, 'goal.html');
  await snapshotPage.locator('#pin').click();
  await snapshotPage.locator('#lever').focus();
  await snapshotPage.keyboard.press('ArrowLeft');
  const pinned = await saveSnapshot('pinned-snapshot');
  assert.equal(pinned.pins[0][0], 'projection');
  assert.match(await snapshotPage.locator('#pin').textContent(), /Clear pinned plan/i);
  assert.equal(await snapshotPage.locator('#lever').inputValue(), '19500');
  await snapshotPage.close();
  console.log('Actions: all sandbox fallbacks, amount masking, print layout, downloads and state round trips passed.');

  if (withScreenshots && !noFont) {
    for (const colorScheme of ['light', 'dark']) {
      const shot = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme, reducedMotion: 'reduce' });
      for (const [name, suffix, view] of [
        ['picks.html', 'picks-allocation', 'allocation'], ['goal.html', 'goal', 'projection'], ['audit.html', 'audit', 'score']
      ]) {
        await open(shot, name);
        await shot.locator(`[data-view="${view}"]`).click();
        await shot.evaluate(() => window.scrollTo(0, 0));
        await shot.screenshot({ path: path.join(root, 'docs', `${suffix}-${colorScheme}.png`), fullPage: true });
      }
      await open(shot, 'goal.html');
      await shot.locator('[data-canvas-action=share]').click();
      await shot.screenshot({ path: path.join(root, 'docs', `share-sheet-${colorScheme}.png`) });
      await shot.close();
    }
    const wide = await browser.newPage({ viewport: { width: 1280, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' });
    await open(wide, 'audit.html');
    await wide.screenshot({ path: path.join(root, 'docs', 'audit-desktop-light.png'), fullPage: true });
    await wide.close();
  }
  assert.deepEqual(errors, []);
  console.log('Interactions: mouse and touch crosshair drag, keys, goal handles, heatmap inputs, shared crosshair, Sankey and donut tooltips, legacy chart and table, blanks, lever, risk split, scatter picks, pin and gap cards.');
  console.log('Stack folding and mobile transpose passed. Browser: zero console errors or external requests.');
} catch (error) {
  if (errors.length) console.error(errors.join('\n'));
  throw error;
} finally {
  await browser.close();
  await rm(scratch, { recursive: true, force: true });
}
