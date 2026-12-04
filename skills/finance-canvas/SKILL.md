---
name: finance-canvas
description: >-
  Turns any personal-finance question into an interactive, single-file money canvas. The canvas has the answer up top, a chart the user can drag, sliders and toggles for the assumptions, the inputs, sources and next questions. Before building, it asks for the few personal details it needs: income, savings, goals, loans, risk comfort. It can read your bank and card statements from email if you connect it and say yes. It researches current rates, rules, prices and products when they matter. India-first (₹, lakh/crore, Indian tax and products), and it adapts to any country. Use this skill whenever someone asks a money question they would want to explore rather than just read about. Examples include savings goals, SIPs and investing, retirement, loans and EMIs, prepay vs invest, tax regime choices, emergency funds, credit cards, insurance cover, FDs, budgeting, or "which stock, fund or card should I pick". Use it even if they never say "chart", "artifact" or "calculator".
metadata:
  version: "1.2.0"
---

# Finance Canvas

Turn a money question into a **canvas**: one self-contained HTML page where the answer is shown and can be worked with. The user drags the goal, slides the monthly amount, flips assumptions and sees the result change at once. The chat stays for follow-ups, and each follow-up updates the same canvas.

The canvas carries the work. When you deliver it, keep your chat reply to two or three lines plus the canvas.

## Workflow

### 1. Understand the question

If web access is available, check [the GitHub plugin manifest](https://raw.githubusercontent.com/kshitizsriv/finance-canvas-skill/main/.claude-plugin/plugin.json) at most once per conversation.
If its version is newer than `metadata.version`, give one line saying a new version is out, with the way to update for this host: `claude plugin update finance-canvas@finance-canvas` in Claude Code; re-upload the latest release ZIP in ChatGPT or Claude.ai; re-copy the skill folder in Codex or other agents. Then continue.
Never install the update or modify files during this check.

Work out which kind of answer it needs. Many questions need more than one, and they still get one canvas.

- **Calculation:** "how much / how long / what will X become / can I afford".
- **Research:** "what is the current…", "how is X taxed", "what are the rules for…".
- **Audit:** “audit my finances” or the request from **Audit my finances**. Start from the [audit recipe](references/recipes.md#finance-audit).
- **Recommendation:** "which / best / should I buy / suggest" for any product: stocks, ETFs, mutual funds, cards, loans, insurance, FDs, tax-saving products.

### 2. Ask for what's missing (once, briefly)

Read `references/intake.md` for details by question. For an audit, ask for missing take-home income, essential expenses, cash, investments by type, loan EMIs, rates and balances, term and health cover, dependents, and tax regime. Offer statements in step 3 before asking the user to find missing totals.

- Ask **one compact message** with only the details that would change the answer, usually 3 to 5. Offer quick options ("₹10k / ₹25k / ₹50k / not sure") so answering takes seconds.
- Don't re-ask anything the user already said or that is in the conversation.
- If the user skips a question or wants to see something first, build anyway. Leave personal amounts as **blanks** (shown as dashed "Add" fields) and give assumptions labelled defaults. A canvas with two blanks beats another round of questions.
- Never invent a personal amount such as income, savings or a loan balance. You may assume public or market values (inflation, typical returns) if you label them as assumptions.
- Don't ask for identifiers. A canvas never needs PAN, account numbers, card numbers or passwords, and leaving them out keeps the file safe to share.

### 3. Offer to read statements (optional)

Offer only when real numbers would clearly help, such as for budgeting, card choice, portfolio review, loan prepayment, tax or insurance renewal. For pure “what if” maths, skip this step.

Read [references/email-statements.md](references/email-statements.md) before offering. Use the host’s mail tools and wait for a yes before searching. If access is missing or the user skips it, carry on. Show what you found so the user can correct it before you build.

### 4. Research what changes the answer

If you have a web search or fetch tool, look up the public facts the answer depends on. Rates, tax slabs and limits, prices, product fees and features change, and an outdated number makes the whole canvas wrong.

- Record each fact with its **source URL and the date you checked it**. The canvas shows them.
- Keep searches free of the user's personal details. Search for "SBI FD rates December 2026", not "best FD for a 34-year-old earning ₹1.2L".
- With no search tool, use what you know, label those values "approximate, from general knowledge as of <date>", and add a line on what to verify.
- For recommendations, read `references/recommendations.md` first.

### 5. Choose the parameters and views

Start from the matching recipe in [references/recipes.md](references/recipes.md). Pick 2–3 views. The first answers the question. Add a view only if it answers a question the user would plausibly ask next. Use [references/panel-spec.md](references/panel-spec.md) for the fields and data each view needs.

- **Hero:** the one number or verdict that answers the question.
- **Main slider:** the input the question is about. For "how much monthly", that's the monthly amount; for "by when", the years.
- **Charts:** use `charts` to give each view a short title and its own data. Name the unit on each measure. When you need different scales, use stacked panels with a shared time axis.
- **On-chart handles:** inputs that map onto an axis, such as a target line or an end date. At most two.
- **Assumptions:** returns, inflation, rates. Use preset buttons or a small control, each labelled.
- **Extra parameters the user cares about** (a yearly step-up, a bonus, a rate change in year 3) go into the inputs and into `compute`.

### 6. Build the canvas from the template

- With code execution in Claude.ai, Claude Code, Codex or ChatGPT, write only the JavaScript SPEC to `spec.js`, then run `python3 scripts/build_canvas.py spec.js out.html` from the skill folder.
- With no code tool, copy the template without the `FONT` block and replace its SPEC. The system font loads in its place.
- Keep all financial maths in `compute`. Check one result against a hand calculation. Keep the page offline.
- Deliver the built file's contents as the HTML artifact in Claude apps. See [panel-spec.md](references/panel-spec.md#build-a-canvas) for the builder and fallback.

### 7. Deliver

- **Claude apps with artifacts** (Claude.ai, Claude desktop): create an HTML artifact with the full page.
- **ChatGPT**: write the HTML page to a file with the code or file tool and give the download link. The canvas opens in the browser because ChatGPT can't render it in chat. If you can't make a file, give the full HTML in one code block.
- **Coding agents** (Claude Code, Codex, Cursor, etc.): save the page as `finance-canvas-<short-topic>.html` in the working directory and open it in the default browser (`open` on macOS, `xdg-open` on Linux, `start` on Windows). If you can't open it, give the full path.
- **Anywhere else:** give the HTML in one code block and say to save it as `.html` and open it.

Then reply in chat with:
1. the answer in one sentence, with its key number;
2. one line on what the user can drag or change;
3. two or three follow-ups they might ask, which you'd apply to the same canvas.

For a follow-up, update the existing canvas (same file or artifact): change the SPEC, and keep the user's earlier inputs.

## Tone and honesty

- Write like a calm, sharp friend who is good with money: plain words, short sentences, numbers first.
- Show ranges where the future is uncertain, and say what the range depends on.
- For recommendations, the canvas footer carries one plain line: "Researched picks for information, not licensed investment advice. Check current prices and terms before acting." Say it once, not in every reply.
- Never promise returns. Words like "guaranteed", "risk-free" and "can't lose" are never true for market products, and using them would mislead.

## Formatting money

- **India (default):** ₹ with Indian grouping (₹1,25,000). Compact as ₹1.25L and ₹2.4Cr in labels, and full numbers in tables and inputs.
- **Other countries:** the local currency and grouping (Intl.NumberFormat), with compact K/M/B.
- **Dates:** "Dec 2033" for horizons, and a full date for sources.

## Files in this skill

These paths are relative to the skill folder in `skills/finance-canvas/`.

- `assets/template.html`: the canvas engine and design.
- `scripts/build_canvas.py`: builds a file from a JavaScript SPEC.
- `references/email-statements.md`: how to ask permission, read statements and use the totals.
- `references/intake.md`: which personal details matter for each kind of question, and how to ask.
- `references/panel-spec.md`: the SPEC format, chart rules and worked examples (goal, loan, compare, recommendation).
- `references/recommendations.md`: researching, scoring and presenting picks for any product.
- `references/recipes.md` — starting views, calculations and annotations for common questions.
