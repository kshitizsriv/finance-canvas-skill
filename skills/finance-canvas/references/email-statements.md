# Read statements from email (optional)

Offer when real numbers would clearly improve the answer. This can help with spending or budgeting, choosing a credit card, reviewing or rebalancing a portfolio, prepaying a loan, doing taxes or renewing insurance. Skip it for pure “what if” maths.

## Check access and ask first

Access comes from the host. Check for a mail tool, such as a Gmail connector or an MCP server that can search and read mail. If it’s missing, give the user one line for their host and carry on with the numbers they share or blanks they can fill in.

- **Claude.ai or Claude desktop** → Settings → Connectors → Gmail.
- **ChatGPT** → Settings → Apps / Connectors → Gmail.
- **Claude Code or Codex** → Add a Gmail MCP server of your choice.

Keep sign-in in the host’s connection flow. Never ask for an email password or app password.

Before searching, tell the user which types of statements you’ll look for, which senders you’ll search, and which dates. Say that nothing from their email leaves the chat or their offline canvas. Wait for a yes.

## Search only for the statements you agreed on

- Look for credit card or bank account statements, mutual fund CAS (CAMS, KFintech, NSDL or CDSL), demat statements or contract notes, loan statements, insurance premium notices, or salary slips when relevant.
- Search the last 3–6 months by default. Use 12 months for tax or insurance. Read only matching messages and leave personal conversations unopened.
- Keep email content out of web search.
- Many Indian statement PDFs use passwords based on PAN and date of birth. Never ask for those details or the password. Use the summary in the email body, ask for an unlocked copy, or skip the statement.

## Show the totals before building

Pull just what the question needs. Use monthly spend by merchant category, balances, holdings with values, loan EMI, rate and outstanding amount, or premiums and due dates. Leave out raw transactions.

Show a short **What I found** list of 5–8 lines, with the source month on each line. Give the user a chance to correct the numbers before building.

## Put the totals in the canvas

Use `role: 'personal'` and a note with the statement month, such as `note: 'from email, Nov 2026'`. Keep the page offline. Include only the totals and categories needed for the answer. Leave out names, addresses, transaction-level counterparties, and all account and card numbers, including the last four digits.
