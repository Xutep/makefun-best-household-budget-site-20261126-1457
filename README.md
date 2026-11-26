# Alder — Household Budget Site

[![make.fun](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![Rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Xutep/makefun-best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![Reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Xutep/makefun-best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

A complete household budget site for the Alder family: a monthly dashboard,
transactions, category budgets, savings goals, recurring bills and reports —
all working in the browser, with no build step and no network requests.

- **Dashboard** — income vs spending, savings rate, spending by category,
  6-month trend, upcoming bills and recent transactions.
- **Transactions** — add, filter and delete income and expenses; everything
  is saved in your browser (localStorage).
- **Budgets** — monthly limits per category with live progress bars and
  over-budget warnings.
- **Goals** — savings goals with progress, add funds, create your own goal.
- **Bills** — recurring household bills with due dates; mark them paid.
- **Reports** — month-by-month income vs spending, category totals and a
  CSV export of the month's transactions.

## Run it

```sh
node serve.ts
```

Then open <http://localhost:8080> in a desktop browser or on a phone.
`app/` is plain static files — any static server works.

## How it is built

- `app/index.html` — the page shell and navigation
- `app/style.css` — the whole design, one stylesheet
- `app/data.js` — the household's seed data and the local store
- `app/charts.js` — SVG donut and bar charts, drawn from the data
- `app/views.js` — one renderer per page (dashboard, transactions,
  budgets, goals, bills, reports)
- `app/main.js` — hash router and all the controls
- `main.ts` — hands the site in (copies `app/` and `screenshots/`,
  writes `dossier.json`)

Built for the [make.fun](https://make.fun/bounty/best-household-budget-site-20261126-1457)
"Make the best household budget site" bounty. Try make.fun yourself:
<https://make.fun/r/ws5xj46w>
