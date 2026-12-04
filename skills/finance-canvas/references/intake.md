# Intake: what to ask, and when

The goal is the **fewest questions that change the answer**. Every extra question is friction. The canvas can carry blanks, and the user can fill them there.

## How to ask

- One message, at most 5 short questions, numbered, each with quick options.
- Put the most important question first.
- End with: "Skip any. I'll leave a blank you can fill in on the canvas."
- If the question already contains the key numbers, ask nothing and build.

Example:

> To build this, a few quick things (skip any):
> 1. How much can you invest each month? (₹10k · ₹25k · ₹50k · other)
> 2. Already saved for this? (none · ~₹1L · ~₹5L · other)
> 3. How comfortable are you with ups and downs? (low · medium · high)

## Base profile (only what's relevant)

| Detail | Why it matters | Default if skipped |
|---|---|---|
| Country / currency | Rules, products, formatting | India, ₹ (ask only if unclear) |
| Age (or years to retirement) | Horizon, insurance, eligibility | Blank, unless it's the core input |
| Take-home income (monthly) | Affordability, EMI share, cover | Blank |
| Monthly expenses (essential) | Emergency fund, runway, cover | Blank |
| Savings and investments | Starting point, overlap | Blank |
| Loans and EMIs | Debt load, prepay questions | Blank |
| Dependents | Insurance cover, emergency fund | Blank |
| Risk comfort | Return assumptions, product choice | Medium, labelled |
| Horizon / deadline | Every projection | Blank (often the main input) |
| Tax regime / slab (India) | Post-tax maths | Researched current default regime, labelled |

## By kind of question

| Question type | Usually needed | Nice to have |
|---|---|---|
| Savings goal ("₹X by year Y") | target, horizon, monthly amount, already saved | risk comfort, step-up % |
| SIP / investing growth | monthly amount, years | lump sum, step-up %, risk comfort |
| Retirement | age, retirement age, monthly expenses today, savings | EPF/NPS balances, inflation view |
| Loan / EMI / affordability | amount, rate, tenure, income | other EMIs |
| Prepay vs invest | outstanding loan, rate, remaining tenure, spare amount | tax benefit used, expected return |
| Tax regime (India) | annual income, main deductions (80C, 80D, HRA, home-loan interest) | employer NPS |
| Emergency fund | essential monthly expenses, cash available | income stability, dependents |
| Insurance cover | income, dependents, loans, existing cover | age, goals to fund |
| Credit card choice | monthly spend by category, fee comfort | existing cards, lounge or travel use |
| FD / deposit choice | amount, tenure, need for liquidity | tax slab, senior citizen |
| Stock / fund / ETF picks | amount, horizon, risk comfort, market (India / US / both) | existing holdings, sectors to avoid |
| Budget / spending | income, main expense categories | goals to fund |

## Turning answers into inputs

- Every detail you collect becomes an **input** in the SPEC. Give it a role:
  - `personal`: the user's own number;
  - `assumption`: a value you chose and labelled;
  - `public`: a researched fact with its source.
- "Not sure" on a personal amount → blank (`value: null`). "Not sure" on risk → medium, labelled.
- Don't store anything the canvas doesn't use.
