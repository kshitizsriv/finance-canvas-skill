# Canvas recipes

Start with the row closest to the question. Use its first view for the answer, then pick one or two views that answer a natural follow-up. The sketches use result keys from `compute`. Look up the chart fields in [panel-spec.md](panel-spec.md).

| Use case | First view | Second view | Third view |
|---|---|---|---|
| Savings goal | Projection · band | Where it comes from · area | What-if · heatmap |
| SIP / investing | Growth · band | Deposits vs growth · area | Step-up effect · line |
| Retirement | Lifetime · line | Yearly need · bars | What-if · heatmap |
| Loan / EMI | Payoff · multiples | Prepay · line | What-if · heatmap |
| Prepay vs invest | Head-to-head · compare | Over time · line | What-if · heatmap |
| Tax regime (India) | Old vs new · two waterfalls | Break-even · line | Per slab · dumbbell |
| Emergency fund | Runway · progress | Burn-down · line | |
| Budget / spending | Flow · Sankey | vs 50/30/20 · dumbbell | Monthly trend · stacked bars |
| Credit card pick | Net value · stacked bars | Break-even · line | List or table |
| Insurance cover | Need · waterfall | Quotes · compare | |
| FD / deposits | Maturity · bars | Ladder · timeline | After tax · dumbbell |
| Stock / fund picks | Map · scatter | Allocation · donut | List or table |
| Portfolio review | Now vs target · dumbbell | Rebalance · diverging bars | Concentration · bars |
| Net worth | Net worth · waterfall | Mix · donut | |
| Finance audit | Scorecard · scorecard | Net worth · waterfall | Cash flow · Sankey |

## Savings goal

- **Inputs** — target, already saved, monthly amount, years, range of returns, annual step-up and inflation if relevant.
- **Charts** — `band` with a target reference and a horizon handle, `area` for deposits and growth, `heatmap` for monthly × years with a midpoint of zero.
- **Compute** — `series: [{ x, low, high, put, growth }]` by time and `gap` as low-case ending value minus the goal. Apply any inflation toggle to contributions and balances on the same basis.
- **Annotations** — mark the first point that reaches the target and the first point when growth exceeds deposits, if either is in range.

## SIP / investing

- **Inputs** — monthly SIP, lump sum, years, return range and step-up.
- **Charts** — `band` on `series`, `area` on `series`, `line` on `stepUp`.
- **Compute** — `series: [{ x, low, high, deposits, growth }]` and `stepUp: [{ x, stepped, flat }]`. Run both step-up paths at the same return so they compare cleanly.
- **Annotations** — mark the year growth passes deposits or show the extra amount at the last year.

## Retirement

- **Inputs** — age, retirement age, monthly expenses today, savings, contributions, inflation and return assumptions.
- **Charts** — `line` for lifetime savings, `bars` for retirement expenses, `heatmap` for retirement age × return.
- **Compute** — `series: [{ age, balance }]`, `expenses: [{ age, need }]` and `lasts` as the age the balance reaches zero. Return `{ value: lasts, capped: true }` from the heatmap extractor when savings last past the modelled age, so the grid shows a value like 100+.
- **Annotations** — mark retirement with a vertical line and the age the money runs out with a point.

## Loan / EMI

- **Inputs** — outstanding principal, annual rate, remaining term and any prepayment.
- **Charts** — `multiples` with principal and interest `bars` and outstanding `line`, `line` for a prepayment comparison, `heatmap` for rate × tenure → EMI.
- **Compute** — run a monthly amortization schedule. Return `emi`, `schedule: [{ year, principal, interest, balance }]` and `comparison: [{ year, regular, prepaid }]`. Use the same year in both payoff panels.
- **Annotations** — mark the earlier payoff and the interest saved. Say whether a prepayment reduces EMI or term.

## Prepay vs invest

- **Inputs** — outstanding balance, available lump sum, loan rate, loan term, investment return and relevant tax assumptions.
- **Charts** — `compare` at the same end date, `line` for the difference along the way, `heatmap` for loan rate × return with midpoint zero.
- **Compute** — `compare: [{ label, value }]`, `series: [{ x, gap }]` and final `gap`. Track both the outstanding balance and invested amounts, and match cash outflows for a fair comparison.
- **Annotations** — mark the crossover if the sign changes. With constant rates there may be no crossover after the starting point.

## Tax regime (India)

- **Inputs** — tax year, income by type and deductions that apply under either regime. Research current slabs, deductions, rebates and cess.
- **Charts** — `multiples` with two `waterfall` panels, `line` for tax vs old-regime deductions, `dumbbell` for old vs new tax in each slab, with separate rows for cess and rebate.
- **Compute** — `oldSteps` and `newSteps` start with salary, subtract the standard deduction and any other old-regime deductions, and show taxable income as a subtotal. Put tax including cess in the final total bar from zero. Return `series: [{ x, old, new }]`, `slabs: [{ label, a, b }]` and estimated taxes.
- **Annotations** — mark the deductions needed for an actual break-even within the range tested.

## Emergency fund

- **Inputs** — essential monthly expense, cash available, and target months of cover.
- **Charts** — `progress` on cash vs target, `line` for cash over time with no income.
- **Compute** — `progress: { value, target, label, targetLabel }`, `series: [{ month, cash }]` and fractional months covered. Keep costs and cash on the same time basis.
- **Annotations** — on burn-down, mark the date cash reaches zero if expenses are positive.

## Budget / spending

- **Inputs** — take-home income, costs by category, savings and any statement totals by month. Ask before reading email.
- **Charts** — `sankey` for income → needs, wants and savings → categories, `dumbbell` for actual vs 50/30/20, `bars` for monthly totals when available.
- **Compute** — `nodes`, `links`, `rows: [{ label, a, b }]` as shares of take-home pay, and `trend: [{ label, needs, wants, savings }]`. Account explicitly for a deficit and keep unclassified spend in Other.
- **Annotations** — if useful, flag a documented one-off on the trend.

## Credit card pick

- **Inputs** — monthly spend by category and practical constraints. Research reward rates, caps, fees and waivers.
- **Charts** — sorted `bars` for category rewards and negative fee, `line` for net value vs monthly spend. Include a table with the net total and fee assumptions.
- **Compute** — `cards: [{ label, ...rewardsByCategory, fee, net }]` and `series: [{ x, ...netByCard }]` at an unchanged category mix.
- **Annotations** — mark where the leading card pays back its fee or overtakes another.

## Insurance cover

- **Inputs** — income replacement period, loans, dependent goals, available assets, existing cover and researched quotes.
- **Charts** — `waterfall` for the cover gap, `compare` for annual premiums at comparable cover and terms.
- **Compute** — `steps: [{ label, value, total }]` for income replacement, loans and goals less assets and cover. Return `compare: [{ label, value, note }]` with cover in each note.
- **Annotations** — label the resulting cover gap as the total step.

## FD / deposits

- **Inputs** — deposits or quotes, maturity dates, posted rates, compounding and applicable tax rate.
- **Charts** — `bars` for maturity values by bank, `timeline` for the ladder, `dumbbell` for gross vs after-tax maturity.
- **Compute** — `bars: [{ label, maturity }]`, `events: [{ x, label, amount, group }]` with ISO dates, and `rows: [{ label, a, b }]`.
- **Annotations** — call out the next maturity in its event label or note.

## Stock / fund picks

- **Inputs** — amount, market, risk, horizon and holdings. Research the options and criteria before scoring.
- **Charts** — `scatter` for the pick map, `donut` for actual and target by risk bucket, plus List or Table.
- **Compute** — `items` with scores, coordinates, picks and weights. Return `slices: [{ label, group, value, target }]` and `splitAmounts`. Show any unallocated balance.
- **Annotations** — show picked funds on the map and the target in the outer ring.

## Portfolio review

- **Inputs** — holdings with current values, desired allocation, total portfolio value and constraints for trading.
- **Charts** — `dumbbell` for current vs target, `bars` for signed buys and sells, `bars` for concentration by name.
- **Compute** — `rows: [{ label, a, b }]`, `trades: [{ label, amount }]` and `top: [{ label, weight }]`. Positive trades are buys. Negative trades are sales.
- **Annotations** — identify the largest concentration or material trade in the labels or caption.

## Net worth

- **Inputs** — asset values and debts as of the same date, using the same currency.
- **Charts** — `waterfall` from assets through liabilities to net worth, `donut` for asset allocation.
- **Compute** — `steps: [{ label, value, total }]` with negative liabilities and `slices: [{ label, value }]` for nonnegative assets. Keep the amount of debt in the waterfall.
- **Annotations** — label net worth as the final total.

## Finance audit

Start here when someone says “audit my finances” or pastes the request from the canvas button. Use the numbers they have already provided. Ask for the missing take-home pay, essential costs, cash, investments by type, loan balances, rates and EMIs, term and health cover, dependents and tax regime. Ask about age and goal progress when they matter to the score. Offer to read statements in step 3 and wait for approval.

- **Hero** — “Money health 72 / 100 · 3 things to fix.” Explain that these are rules of thumb. Use seven weighted checks, with the weight for each one printed in the method. Good earns the full weight, Watch half and Fix zero. Exclude inapplicable checks from the denominator. Show missing values as unscored, and say what is missing.
- **Scorecard** — Make every threshold an editable assumption. Return `checks: [{ label, value, unit, domain, target, status, why }]` and use `{ id: 'score', title: 'Scorecard', kind: 'scorecard', from: 'checks' }`.
- **Net worth** — Return `steps` with cash, investments and other assets, less outstanding loans. End with net worth as the total.
- **Cash flow** — Return `nodes` and `links` from take-home income through commitments, flexible costs and savings. Show an explicit funding gap when expenses exceed income.
- **Top 3 fixes** — Use gap cards with a believable yearly cash impact and a `set` object. Label extra premiums and transfers as costs or allocations. Change a reported goal status only when the user has confirmed the change.
- **Tax** — Record the current regime and ask for eligible earnings and deductions before estimating any change. Cite current sources for researched rates or actual quotes.

| Check | Good | Watch | Fix |
|---|---|---|---|
| Savings rate | At least 20% | 10% to below 20% | Below 10% |
| Emergency cash | At least 6 months of essentials | 3 to below 6 months | Below 3 months |
| EMIs ÷ take-home | Below 30% | 30% through 40% | Above 40% |
| Term cover ÷ yearly take-home | At least 10× with dependents | 5× to below 10× | Below 5×. Without dependents, leave unscored. |
| Family health cover | At least ₹10 lakh | ₹5 lakh to below ₹10 lakh | Below ₹5 lakh |
| Equity share | In the user's band for age, horizon and risk | Within an editable buffer of the band | Outside the buffer |
| Goals on track | 100% | 60% to below 100% | Below 60%. Leave unscored when there are no goals. |
