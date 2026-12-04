# The canvas SPEC

`assets/template.html` renders whatever `SPEC` describes. You choose the parameters; the template handles layout, charts, dragging, mobile, dark mode and accessibility.

## Contents

1. Choosing parameters
2. SPEC fields
3. Chart kinds, annotations, heatmaps and small multiples
4. Examples: goal, loan comparison, emergency fund, recommendation

## 1. Choosing parameters

You decide what matters for this user's question. Rules of thumb:

- **Hero = the answer.** The one number, range or verdict that answers the literal question.
- **Lever = the input the question is about.** "How much monthly" → monthly. "By when" → years. "Is ₹X enough" → the target or amount.
- Use [the recipes](recipes.md) to choose 2–3 views. The first view answers the user's question. Give the other views distinct jobs. Match each chart to its data.

| The result is… | `chart.kind` |
|---|---|
| a value over time (with uncertainty) | `band` (low/high) or `line` |
| 2–3 options, one measure | `compare` |
| an amount vs a target | `progress` |
| values per period or category | `bars` (set `stack: true` for parts of a whole) |
| many items × several measures (picks) | `scatter`, plus the `list` view |
| a single number | `scorecard` | `from?, unit?` | `rows: [{ label, value, unit?, domain: [min,max], target: [low,high], status, why }]`. Use `multiple` for a ratio shown with ×. Status is `good`, `watch`, `fix` or `na`. Use null for a missing or inapplicable value. |
| `metric` (no chart) |

- **Handles:** for `band`/`line`, `reference.input` makes a target line draggable, and `xHandle.input` makes the horizon draggable. Use them when an input maps naturally onto an axis.
- **Assumptions** you don't control (return, inflation, rate scenarios): a `choice` input (segmented buttons) or a `toggle`. Mark them `role: 'assumption'`, and use `'public'` with a source when researched.
- **Importance:** 3 means the user needs it to read the answer. 2 means they'll likely tweak it. 1 is detail. Keep the main column uncluttered: one lever, at most two choice rows and two toggles.
- **Extra parameters** the user mentions (step-up, bonus, rate reset, a lump sum in year 3) are just more inputs that `compute` uses.

## 2. SPEC fields

```js
const SPEC = {
  title, eyebrow, asOf: 'YYYY-MM-DD', currency: 'INR', locale: 'en-IN',
  inputs: [ /* see below */ ],
  lever: 'inputKey',                    // numeric input shown as the main slider (optional)
  compute(v) { return {...} },          // ALL maths. v = { key: value, ..., _picks, _weights }
  hero(r, v, f) { return { big, sub, verdict, tone: 'good'|'bad'|'neutral' } },
  actions: true,                        // false hides Audit my finances and Share report
  charts: [{ id, title, kind, from, /* kind fields below */ }],
  views: ['list', 'table'],             // optional List in addition to chart buttons and Table
  table: { from: 'series', columns: [{ key, label, unit }] }, // optional first chart fallback
  annotations(r, v, f) { return [{ chart: 'projection', x: 7, y: 2500000, kind: 'point', label: 'Goal reached' }] },
  marker(r, v, f) { return { value, label } | null },   // optional mark on the lever slider
  cards(r, v, f) { return [{ title, detail, set: { inputKey: value } }] },  // one-tap changes
  cardsTitle: 'Ways to close the gap',
  method: 'plain words', formula: 'optional, plain text', excludes: ['...'],
  sources: [{ title, url, date }],
  followUps: ['questions the user might ask next'],
  disclaimer: 'one line',
  chartLabel: 'screen-reader summary of the chart'
};
```

**Inputs:**

```js
{ key, label, unit, value, role, importance, min, max, step, note, options, presets, labels, required }
```

| `unit` | Rendered as |
|---|---|
| `'money'`, `'percent'`, `'years'`, `'months'`, `'number'` | an editable field (or the lever slider) |
| `'choice'` | segmented buttons; needs `options: [{ label, value }]` |
| `'toggle'` | a switch (`value: true/false`) |
| `'split'` | a draggable 3-part bar; `value: [low, mid, high]` adds to 100. Optional `labels`, and `presets: [{ label, value: [..] }]` |

- `role`: `'personal'` (the user's own), `'assumption'` (yours, labelled) or `'public'` (researched; add a `note` such as 'RBI, 4 Dec').
- A personal numeric input with `value: null` is a **blank**. The hero then asks for it, and `compute` doesn't run until it's filled. Set `required: false` for optional ones.

**`f` helpers** (passed to hero, marker and cards):
- `f.money(v)` gives compact values (₹25L, ₹2.4Cr, $1.2M); `f.money(v, true)` gives full values (₹25,00,000).
- `f.pct(v)`, `f.num(v)`.
- `f.yearLabel(years)` → 'Dec 2033' counted from `asOf`; `f.monthLabel(months)` likewise.

**Units for axes and tables:** `'money' | 'percent' | 'years' | 'months' | 'number' | 'yearFromNow' | 'monthFromNow'`.

## 3. Chart kinds and data

Each chart needs a unique `id` and a short `title`. List and Table are reserved view ids. `from` picks the property in the output of `compute`. Omit it to use the defaults below. A legacy `chart: { kind, ... }` renders as a single chart. List reads `items` and remains useful for picks.

Every chart has a table. The Table button shows the current chart’s table. You can set `table: { from, columns: [{ key, label, unit }] }` on a chart to show additional columns. A top-level `table` customizes the first chart’s table. Wide tables scroll inside the canvas and keep the first column visible. Below 480 px, a table with more than four columns offers transposition when it reduces the column count. Name units with `unit`, or set `xUnit` and `yUnit` on a scatter.

| Kind | Fields on the chart | Default data in `compute` |
|---|---|---|
| `line` | `x, xFormat, unit, lines: [{ key, label, short?, dash? }]` | `series: [{ x, ...values }]` |
| `band` | Line fields plus `low, high, bandLabel?, lowLabel?, highLabel?` | `series: [{ x, low, high, ...values }]` |
| `area` | `x, xFormat, unit, areas: [{ key, label }]` | `series: [{ x, ...parts }]` |
| `bars` | `x?, xFormat?, unit, stack?, bars: [{ key, label }]` | `bars` or `series: [{ label, ...values }]`. Use positive and negative values for diverging bars. A bar or area stack with more than five series keeps the four largest by total absolute value and folds the rest into Other. Other keeps positive and negative contributions on their respective sides. The table keeps the named series. |
| `compare` | `unit, better: 'lower' or 'higher', caption?` | `compare: [{ label, value, note? }]` |
| `progress` | `unit, caption?` | `progress: { value, target, label, targetLabel? }` |
| `scatter` | `xLabel, yLabel, xUnit, yUnit, legend?: [{ group, label }]` | `items: [{ id, label, x, y, size?, sizeLabel?, picked, group?, groupLabel?, score?, why?, amount?, weight?, sources? }]` |
| `waterfall` | `unit` | `steps: [{ label, value, total?, shortLabel? }]`. A total starts from zero and resets the running sum to its value. Use negative changes for deductions. Totals and subtotals are neutral, decreases use the second colour, and the final total has a direct amount label. |
| `sankey` | `unit` | `nodes: [{ id, label }]` and `links: [{ from, to, value }]`. With `from`, return an object with both arrays at that key. Use positive amounts and two or three levels without cycles. Small flows fold into Other beyond 14 nodes. |
| `donut` | `unit, targetUnit?, totalLabel?` | `slices: [{ label, value, target?, group? }]`. Supply target values in the same unit or set `targetUnit`. The outer ring shows target shares. Up to three groups, six slices and Other. |
| `heatmap` | `x: { input, values }, y: { input, values }, value: (r) => number, center?, valueLabel?, unit` | The engine reruns `compute` for each cell. See below. |
| `timeline` | `xFormat?, unit?` | `events: [{ x, label, amount?, group? }]`. Use ISO dates such as `2027-06-30` or numeric periods with `xFormat`. |
| `dumbbell` | `unit, aLabel, bLabel` | `rows: [{ label, a, b }]` |
| `multiples` | `panels: [{ id, title, kind, from, ...kindFields }]` | Each panel reads its own data. Panels with numeric x share one time axis and crosshair. Two waterfalls use the same value scale. |
| `metric` | no chart fields | Hero only. |

- For a line or band, use `reference: { input, label }` to make a draggable target, or `{ key, label }` for a fixed value returned by `compute`. Use `xHandle: { input }` for the horizon.
- Scatter uses the low, medium and high groups in that order. List toggles update `v._picks[id]`. List weights update `v._weights[id]` to 1, 2 or 3. Respect both in `compute`. A risk split can return `splitAmounts: [low, mid, high]`.
- Line, band and area let the reader follow values with a pointer or arrow keys. Use compact labels for crowded charts. The table keeps the full labels and values.

### Annotations

Return up to three meaningful milestones per chart. `chart` is a chart id or a panel id. Omit it to use the first chart. `x` uses the chart's numeric x units. Use `point` for a specific value, `vline` for an event across the plot, and `range` with `x2` for an interval.

```js
annotations(r, v, f) {
  return r.firstHit == null ? [] : [{
    chart: 'projection', kind: 'point', x: r.firstHit, y: v.goal,
    label: 'Goal reached · ' + f.yearLabel(r.firstHit)
  }];
}
```

### What-if grid

Use two different numeric inputs and up to eight valid values per axis. Keep `compute` free of side effects. Its output feeds the extractor and the hero. The extractor can return a number or `{ value: number, capped: true }`. A capped value is shown with a plus sign in the grid, tooltip and table. Set `center` for a meaningful split between shortfall and surplus. The current combination is outlined when it is in the grid. Tapping a cell updates both inputs at once.

```js
{ id: 'what-if', title: 'What-if', kind: 'heatmap',
  x: { input: 'monthly', values: [12000, 16000, 20000, 24000, 28000] },
  y: { input: 'years', values: [5, 7, 8, 10] },
  value: (r) => r.endValue - r.target, center: 0, valueLabel: 'Surplus or shortfall', unit: 'money' }
```

### Small multiples

Stack charts when two measures have different scales. Give both panels the same x units and format. The crosshair aligns across panels and the tooltip reads both.

```js
{ id: 'payoff', title: 'Payoff', kind: 'multiples', panels: [
  { id: 'payments', title: 'Payments', kind: 'bars', from: 'schedule',
    x: 'year', xFormat: 'years', unit: 'money', stack: true,
    bars: [{ key: 'principal', label: 'Principal' }, { key: 'interest', label: 'Interest' }] },
  { id: 'balance', title: 'Balance left', kind: 'line', from: 'schedule',
    x: 'year', xFormat: 'years', unit: 'money', lines: [{ key: 'balance', label: 'Balance' }] }
] }
```

## Build a canvas

Write a `spec.js` with one `const SPEC = { ... };` declaration. Helper functions or constants can go above it. From the skill folder run:

```sh
python3 scripts/build_canvas.py spec.js out.html
```

The script copies the bundled template and replaces the JavaScript between the SPEC markers. It reports the output path and size, and stops on missing, repeated or out-of-order markers. Add `--no-font` to build without the embedded Inter subset. With no code tool, copy the template without the block between `FONT-START` and `FONT-END`, then fill the SPEC.

## Report actions

Both actions appear by default. Set `actions: false` to hide them. Give a chart a `takeaway(r, v, f)` function to put a one-line result in the shared summary. The chart title is the fallback.

Format money with `f.money(amount)` and set money fields and axes to `unit: 'money'`. During a hidden-amounts export, `f.amountsHidden` is true and the money formatter emits a masked amount. Keep dates, ratios, percentages and verdicts independent of the amount. Give sources as public links only.

The PDF stacks all chart views, lists and the selected chart's data table. An ordinary HTML snapshot restores the current inputs, split, picks, weights, view and pinned comparison. A hidden-amounts snapshot is a static report and leaves the private SPEC and live state out of the file. Charts can still show relative values. Both formats work offline.

A scorecard row shows a value on its `domain` with a shaded `target` band and the supplied status and reason. Pick the value, thresholds, status, score and reason in `compute`. Use the existing `cards` callback for editable scenarios with a yearly impact.

## 4. Examples

### A. Savings goal (band, two handles, lever, cards)

`assets/template.html` ships with this example filled in. Read its SPEC as the reference pattern: blanks, a choice, a toggle, a solver marker and gap cards.

The next examples show legacy one-chart syntax. Browse [recipes.md](recipes.md) for how to extend them with follow-up views.

### B. Prepay the loan or invest? (compare)

```js
inputs: [
  { key: 'extra', label: 'Spare amount', unit: 'money', value: 500000, min: 10000, max: 5000000, step: 10000, role: 'personal', importance: 3 },
  { key: 'outstanding', label: 'Loan left', unit: 'money', value: 3000000, role: 'personal', importance: 2, min: 0, max: 50000000, step: 50000 },
  { key: 'rate', label: 'Loan rate', unit: 'percent', value: 8.5, min: 5, max: 15, step: 0.05, role: 'personal', importance: 2 },
  { key: 'years', label: 'Years left', unit: 'years', value: 15, min: 1, max: 30, step: 1, role: 'personal', importance: 2 },
  { key: 'ret', label: 'Investment return', unit: 'choice', value: 10, role: 'assumption', importance: 3,
    options: [{ label: '8%', value: 8 }, { label: '10%', value: 10 }, { label: '12%', value: 12 }] }
],
lever: 'extra',
compute(v) {
  const n = v.years * 12, i = v.rate / 1200;
  const emi = (P) => P * i * Math.pow(1 + i, n) / (Math.pow(1 + i, n) - 1);
  const interestSaved = (emi(v.outstanding) - emi(v.outstanding - v.extra)) * n - v.extra; // keep tenure, lower EMI
  const invested = v.extra * Math.pow(1 + v.ret / 100, v.years) - v.extra;
  return { interestSaved, invested, compare: [
    { label: 'Prepay the loan', value: interestSaved, note: 'interest saved' },
    { label: 'Invest instead', value: invested, note: 'growth at ' + v.ret + '%, before tax' } ] };
},
hero: (r, v, f) => ({ big: r.invested > r.interestSaved ? 'Investing wins by ' + f.money(r.invested - r.interestSaved) : 'Prepaying wins by ' + f.money(r.interestSaved - r.invested), sub: 'over ' + v.years + ' years', tone: 'neutral' }),
chart: { kind: 'compare', unit: 'money', better: 'higher', caption: '✓ marks the bigger gain. Investing carries market risk; prepaying is certain.' },
views: ['chart']
```

### C. Is my emergency fund enough? (progress, cards)

```js
inputs: [
  { key: 'cash', label: 'Cash you can reach fast', unit: 'money', value: 150000, min: 0, max: 5000000, step: 5000, role: 'personal', importance: 3 },
  { key: 'expenses', label: 'Essential monthly spend', unit: 'money', value: null, min: 5000, max: 1000000, step: 1000, role: 'personal', importance: 3 },
  { key: 'months', label: 'Months to cover', unit: 'choice', value: 6, role: 'assumption', importance: 3,
    options: [{ label: '3', value: 3 }, { label: '6', value: 6 }, { label: '9', value: 9 }, { label: '12', value: 12 }] }
],
lever: 'cash',
compute(v) { const target = v.expenses * v.months; return { target, covered: v.cash / v.expenses, gap: Math.max(0, target - v.cash), progress: { value: v.cash, target, label: 'You have', targetLabel: v.months + ' months' } }; },
hero: (r, v, f) => ({ big: r.covered.toFixed(1) + ' months covered', sub: 'target ' + v.months + ' months', verdict: r.gap ? 'short by ' + f.money(r.gap) : 'fully covered', tone: r.gap ? 'bad' : 'good' }),
chart: { kind: 'progress', unit: 'money' },
marker: (r, v, f) => (r.gap ? { value: r.target, label: 'Target ' + f.money(r.target) } : null),
views: ['chart']
```

### D. Recommendation (split, scatter, list, table)

Research the candidates first (`references/recommendations.md`). Then put the data in the SPEC and do the scoring in `compute`, so weights and picks stay live:

```js
// Researched data: every number from a source checked today.
const CANDIDATES = [
  { id: 'VOO', label: 'VOO', name: 'Vanguard S&P 500 ETF', group: 'low', sector: 'US large-cap fund', ret5: 14.1, vol: 16, src: { title: 'vanguard.com', url: 'https://…', date: '4 Dec 2026' } },
  // … 8–20 candidates
];
const CRITERIA = [{ key: 'ret5', label: '5-yr return', better: 'higher', weight: 2 }, { key: 'vol', label: 'Volatility', better: 'lower', weight: 2 }];
// SPEC:
inputs: [
  { key: 'amount', label: 'Amount to invest', unit: 'money', value: 1000000, min: 50000, max: 50000000, step: 10000, role: 'personal', importance: 3 },
  { key: 'split', label: 'Risk split', unit: 'split', value: [50, 35, 15], role: 'personal', importance: 3,
    presets: [{ label: 'Conservative', value: [70, 25, 5] }, { label: 'Balanced', value: [50, 35, 15] }, { label: 'Growth', value: [30, 45, 25] }] },
  { key: 'ticket', label: 'Min per pick', unit: 'money', value: 50000, min: 10000, max: 1000000, step: 5000, role: 'assumption', importance: 1 }
],
lever: 'amount',
compute(v) {
  const norm = (c) => { const xs = CANDIDATES.map((x) => x[c.key]), lo = Math.min(...xs), hi = Math.max(...xs); return (x) => hi === lo ? 1 : c.better === 'higher' ? (x - lo) / (hi - lo) : (hi - x) / (hi - lo); };
  const ns = CRITERIA.map(norm), W = CRITERIA.reduce((a, c) => a + c.weight, 0);
  const scored = CANDIDATES.map((x) => ({ ...x, score: CRITERIA.reduce((a, c, k) => a + c.weight * ns[k](x[c.key]), 0) / W }));
  const groups = ['low', 'medium', 'high'], amounts = v.split.map((p) => v.amount * p / 100), items = [];
  groups.forEach((g, gi) => {
    const pool = scored.filter((x) => x.group === g).sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
    const slots = amounts[gi] > 0 ? Math.max(1, Math.min(6, Math.floor(amounts[gi] / v.ticket))) : 0, seen = new Set();
    const auto = [];
    for (const x of pool) if (auto.length < slots && !seen.has(x.sector)) { auto.push(x.id); seen.add(x.sector); }
    for (const x of pool) if (auto.length < slots && !auto.includes(x.id)) auto.push(x.id);
    const picked = pool.filter((x) => v._picks[x.id] ?? auto.includes(x.id));
    const wsum = picked.reduce((a, x) => a + (v._weights[x.id] || 1), 0) || 1;
    pool.forEach((x) => { const on = picked.includes(x), amt = on ? amounts[gi] * (v._weights[x.id] || 1) / wsum : 0;
      items.push({ id: x.id, label: x.label, x: x.vol, y: x.ret5, size: amt, sizeLabel: on ? '₹' + Math.round(amt / 1000) + 'k' : '', picked: on, group: g, groupLabel: g[0].toUpperCase() + g.slice(1),
        score: x.score, amount: amt, weight: v._weights[x.id] || 1, why: x.name + ' · ' + x.ret5 + '% 5-yr · ±' + x.vol + '% swing', tip: x.ret5 + '% / ±' + x.vol + '%', sources: [x.src] }); });
  });
  return { items, splitAmounts: amounts, count: items.filter((i) => i.picked).length };
},
hero: (r, v, f) => ({ big: r.count + ' picks for ' + f.money(v.amount, true), sub: 'scored on 5-yr return and volatility', tone: 'neutral' }),
chart: { kind: 'scatter', xLabel: 'Volatility (risk)', yLabel: '5-yr return a year', xUnit: 'percent', yUnit: 'percent',
  legend: [{ group: 'low', label: 'Low risk' }, { group: 'medium', label: 'Medium' }, { group: 'high', label: 'High' }] },
views: ['chart', 'list', 'table'],
table: { from: 'items', columns: [{ key: 'label', label: 'Pick' }, { key: 'y', label: '5-yr return', unit: 'percent' }, { key: 'x', label: 'Volatility', unit: 'percent' }, { key: 'amount', label: 'Amount', unit: 'money' }] },
disclaimer: 'Researched picks for information, not licensed investment advice. Check current prices and terms before acting.'
```

Declare `CANDIDATES` and `CRITERIA` with `const` just above `const SPEC`, inside the same script.
