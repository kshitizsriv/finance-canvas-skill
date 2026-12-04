# Recommendations: research, score, present

Use this for "which / best / suggest / should I buy" questions about any product: stocks, ETFs, mutual funds, credit cards, loans, insurance, FDs, tax-saving products.

## 1. Pick the category and market from the question

- "Which US stocks…" → US stocks. "Best small-cap fund" → Indian small-cap mutual funds. "Travel card" → Indian credit cards (or the user's country).
- If the market is unclear and it matters, ask once. Otherwise use the user's country.

## 2. Choose criteria (3–6) that fit this user's use case

The criteria must be measurable. Each has a `key`, a `label`, a `unit`, a direction (`better: "higher"|"lower"`) and a weight of 1–3 (how much it matters to THIS user).

| Category | Typical criteria |
|---|---|
| Stocks / ETFs | 3–5 yr return, volatility or beta, valuation (P/E), size, dividend yield, expense ratio (ETFs) |
| Mutual funds | 3–5 yr return vs category, volatility or downside, expense ratio, AUM, rolling consistency |
| Credit cards | effective reward rate on the user's spend, annual fee and waiver spend, lounge or travel benefits, forex markup |
| Loans | interest rate, processing fee, prepayment terms, tenure flexibility |
| Term or health insurance | premium for the user's profile, claim settlement ratio, cover, key exclusions, room-rent limits |
| FDs / deposits | rate for the tenure, senior rate, premature-withdrawal penalty, deposit insurance |

Adapt the criteria to what the user said. For example, "I travel abroad a lot" raises the weight on forex markup.

## 3. Research candidates (8–20)

- Build the candidate list from current, reputable public sources: official sites, exchanges or regulators, fund-house factsheets, well-known data sites.
- Give every number its **source URL and as-of date**. Drop a number you can't source, and leave a candidate out rather than guess.
- Prices move daily and terms change. Note the as-of date on the canvas, and flag anything older than 7 days (prices) or 90 days (fees and terms) as possibly stale.

## 4. Score in code (inside `compute`, so the user can change weights)

- For each criterion, scale values across the candidates to 0–1 (min–max), flipped when lower is better.
- Score = weighted average. Ties are broken by name. Missing a criterion → that candidate is listed under "not enough data".
- Hard filters from the user's facts: a minimum investment above their amount, eligibility (income, age), "already own".

## 5. Pick and size

**Investable products** (stocks, funds, ETFs) with an amount:
- Split into low / medium / high risk buckets using the risk criterion, with defaults by risk comfort: low 70/25/5, medium 50/35/15, high 30/45/25, very high 15/35/50.
- Picks per bucket = the bucket amount ÷ a minimum ticket (₹50,000 by default, an input), capped at 5–6.
- Fill each bucket by score, one per sector or sub-type before doubling up. A broad index fund or ETF anchors a bucket when one fits.
- Give each pick a weight of 1×, 2× or 3×, and show its amount in the user's currency (and USD for US picks).

**Non-investable products** (cards, loans, insurance, FDs): rank them, show the top 3–5, and show a side-by-side comparison of the top 2–3. Where a calculation applies, run it with the user's numbers, for example card rewards net of fee on their spend, or the EMI at each lender's rate.

## 6. Present (canvas)

- **Hero:** "6 picks for ₹10,00,000 · expected ~11% a year · swing ±22%", or for cards, "Best fit: <card> · ₹14,200 a year back on your spend".
- **Chart:** a scatter of the two most important criteria. Picked items are filled and sized by amount; the rest are hollow. Clicking toggles a pick.
- **For investable picks:** a risk-split bar the user can drag.
- **List view:** rank, name, a "why" line (its top two criteria with values), the amount, a weight control and source chips.
- **"How picks work":** the criteria, weights, filters and sizing rules in plain words, plus anything skipped and why.
- **Footer:** "Researched picks for information, not licensed investment advice. Check current prices and terms before acting."
