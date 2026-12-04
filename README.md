# Finance Canvas

An agent skill that turns any personal-finance question into an **interactive money canvas**: a single HTML page with the answer up top, two or three views you can explore, and sliders and toggles for your numbers and assumptions.

> "Can I save ₹25 lakh for a house in 7 years?"
> "Should I prepay my home loan or invest ₹5 lakh?"
> "Is my emergency fund enough?"
> "Which US stocks should I buy with ₹10 lakh?"

The skill asks for the few details it needs, such as income, savings and risk comfort. If it can search the web, it looks up current rates, rules and products, with sources. Then it builds the canvas. It's India-first (₹, lakh/crore, Indian tax and products) and works for any country.

## Install

### Claude Code

In a Claude Code session, add the marketplace and install the plugin.

```text
/plugin marketplace add kshitizsriv/finance-canvas-skill
/plugin install finance-canvas@finance-canvas
```

Or install the skill directly.

```bash
npx skills add kshitizsriv/finance-canvas-skill
```

Or clone the repo and copy the skill from inside it.

```bash
git clone https://github.com/kshitizsriv/finance-canvas-skill.git
cd finance-canvas-skill
mkdir -p ~/.claude/skills/
cp -r skills/finance-canvas ~/.claude/skills/
```

### Claude.ai and Claude desktop

Download `finance-canvas-claude.zip` from the [latest GitHub release](https://github.com/kshitizsriv/finance-canvas-skill/releases/latest). Enable code execution under **Settings → Capabilities** if needed. Upload the ZIP under **Customize → Skills → + → Create skill → Upload a skill**. On versions with a Skills section in Settings, use **Settings → Capabilities → Skills**.

### ChatGPT

Download `finance-canvas-chatgpt.zip` from the [latest GitHub release](https://github.com/kshitizsriv/finance-canvas-skill/releases/latest). In ChatGPT on the web, go to **Plugins → New Plugin → Upload** if that option is available. Workspace admins can also use **Admin console → Plugins → Add → Upload plugin**.

To build both ZIPs from a checkout, run `bash scripts/package.sh`. Find them in `dist/`.

### Codex

From the repo root, copy the skill into `~/.agents/skills/`.

```bash
mkdir -p ~/.agents/skills/
cp -r skills/finance-canvas ~/.agents/skills/
```

If your version uses `~/.codex/skills/`, copy it there instead. Restart Codex after copying.

For other agents, copy the skill into the agent’s skills directory or point your prompt at `skills/finance-canvas/SKILL.md`.

## Use

Just ask a money question. In Claude apps, you get an artifact. In ChatGPT, you get a downloadable HTML file when file tools are available. In coding agents, you get `finance-canvas-<topic>.html`, which opens in your browser. Ask follow-ups ("what if I add a ₹2L bonus each year?") and the same canvas updates.

## Premium look

The canvas adapts to light and dark mode and embeds a small offline subset of [Inter](https://github.com/rsms/inter/releases/tag/v4.1), by the Inter Project Authors, under the [SIL Open Font License 1.1](skills/finance-canvas/assets/fonts/OFL.txt).

**Audit my finances** prepares a request you can review and take back to chat. **Share report** saves a PDF, copies a summary or downloads a snapshot. Turn on **Hide my amounts** to keep numbers out of the export while retaining proportions, dates and percentages. An HTML snapshot with amounts hidden opens as a static report.

[Canvas actions on mobile](docs/goal-light.png) · [Share report sheet](docs/share-sheet-light.png)

## Optional: use your statements

For questions where real numbers help, like spending, card choice, portfolio reviews, loan prepayment, tax or insurance renewal, the skill can offer to read recent statements. It tells you which statements, senders and dates it would search. You get to check the totals before it builds the offline canvas. Account numbers, card numbers and raw transactions stay out of the canvas. You can also type in your numbers or leave blanks to fill later.

Your email is read only through a connector you turn on, and only after you say yes.

## Examples

Open an HTML file in your browser and use the view buttons above the chart. Each example uses illustrative Indian inputs.

[Goal](examples/goal.html) · [Retirement](examples/retirement.html) · [Loan](examples/loan.html) · [Prepay vs invest](examples/prepay-vs-invest.html) · [Tax regime](examples/tax-regime.html) · [Budget](examples/budget.html) · [Credit card](examples/credit-card.html) · [Fund picks](examples/picks.html) · [Finance audit](examples/audit.html)

| Example | Light | Dark |
|---|---|---|
| Audit | [![Audit in light mode](docs/audit-light.png)](docs/audit-light.png) | [![Audit in dark mode](docs/audit-dark.png)](docs/audit-dark.png) |
| Goal | [![Goal in light mode](docs/goal-light.png)](docs/goal-light.png) | [![Goal in dark mode](docs/goal-dark.png)](docs/goal-dark.png) |
| Loan | [![Loan in light mode](docs/loan-light.png)](docs/loan-light.png) | [![Loan in dark mode](docs/loan-dark.png)](docs/loan-dark.png) |
| Tax | [![Tax regime in light mode](docs/tax-regime-light.png)](docs/tax-regime-light.png) | [![Tax regime in dark mode](docs/tax-regime-dark.png)](docs/tax-regime-dark.png) |
| Budget | [![Budget in light mode](docs/budget-light.png)](docs/budget-light.png) | [![Budget in dark mode](docs/budget-dark.png)](docs/budget-dark.png) |

Run the Chrome checks with `node scripts/check-examples.mjs`. Add `--screenshots` to refresh the screenshots and example PDFs, or `--no-font` to exercise the fallback. Set `FINANCE_CANVAS_CHROME` and `FINANCE_CANVAS_PLAYWRIGHT` if those tools are installed in different locations.

## What's inside

```text
.claude-plugin/                      # Claude Code plugin and marketplace
├── marketplace.json
└── plugin.json
.codex-plugin/plugin.json             # ChatGPT / Codex plugin manifest
examples/                             # runnable offline canvases
docs/                                 # screenshots and example PDFs
scripts/
├── check-examples.mjs                # browser and maths checks
└── package.sh                        # builds the ChatGPT ZIP
skills/
└── finance-canvas/
    ├── SKILL.md                      # the workflow the agent follows
    ├── assets/
    │   ├── fonts/OFL.txt             # Inter font licence
    │   ├── plugin-icon.svg           # plugin listing and composer icon
    │   └── template.html             # the canvas engine
    ├── scripts/build_canvas.py       # builds offline HTML from JavaScript
    └── references/
        ├── email-statements.md       # how to read statements with permission
        ├── intake.md                 # what to ask for each kind of question
        ├── panel-spec.md             # how a canvas is described, plus examples
        ├── recipes.md                 # views and calculations by use case
        └── recommendations.md        # researching and scoring picks
```

## Privacy

The canvas is one offline file, with no network calls, trackers or external fonts. Your numbers stay in the file. The skill never asks for PAN, account numbers, card numbers or passwords, and it keeps personal details out of web searches.

## Disclaimer

The canvases are for information and planning. Picks are researched suggestions, not licensed investment advice. Check current prices and terms before acting.

## License

MIT
