# Finance Canvas

An agent skill that turns any personal-finance question into an **interactive money canvas**: a single HTML page with the answer up top, a chart you can drag, and sliders and toggles for your numbers and assumptions.

> "Can I save ₹25 lakh for a house in 7 years?"
> "Should I prepay my home loan or invest ₹5 lakh?"
> "Is my emergency fund enough?"
> "Which US stocks should I buy with ₹10 lakh?"

The skill asks for the few details it needs, such as income, savings and risk comfort. If it can search the web, it looks up current rates, rules and products, with sources. Then it builds the canvas. It's India-first (₹, lakh/crore, Indian tax and products) and works for any country.

## Install

**Claude Code**
```bash
git clone https://github.com/kshitizsriv/finance-canvas-skill.git
cp -r finance-canvas-skill/finance-canvas ~/.claude/skills/
```

**Claude.ai / Claude desktop:** zip the `finance-canvas` folder and upload it under *Settings → Capabilities → Skills*.

**Codex and other agents** that read `SKILL.md` skills: copy the `finance-canvas` folder into the agent's skills directory (for Codex, `~/.codex/skills/`). If an agent has no skills support, point it at `finance-canvas/SKILL.md` in your prompt.

## Use

Just ask a money question. In Claude apps, you get an artifact. In coding agents, you get `finance-canvas-<topic>.html`, which opens in your browser. Ask follow-ups ("what if I add a ₹2L bonus each year?") and the same canvas updates.

## What's inside

```
finance-canvas/
├── SKILL.md                    # the workflow the agent follows
├── assets/template.html        # the canvas engine: charts, sliders, mobile, dark mode
└── references/
    ├── intake.md               # what to ask for each kind of question
    ├── panel-spec.md           # how a canvas is described, plus examples
    └── recommendations.md      # researching and scoring picks
```

## Privacy

The canvas is one offline file, with no network calls, trackers or external fonts. Your numbers stay in the file. The skill never asks for PAN, account numbers, card numbers or passwords, and it keeps personal details out of web searches.

## Disclaimer

The canvases are for information and planning. Picks are researched suggestions, not licensed investment advice. Check current prices and terms before acting.

## License

MIT
