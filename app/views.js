// The Alder budget site's pages: one renderer per route. Each returns
// HTML for #view; main.js wires the controls. All figures come from the
// state in data.js, so every page agrees with every other.

import {
  CATEGORIES, BILLS, categoryById, monthIncome, monthSpending,
  monthSpendingByCategory, monthLabel, shortMonthLabel, money, moneyExact, pct,
} from './data.js';
import { donut, bars } from './charts.js';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function monthNav(state) {
  const idx = state.months.indexOf(state.currentMonth);
  const prev = idx > 0 ? state.months[idx - 1] : null;
  const next = idx < state.months.length - 1 ? state.months[idx + 1] : null;
  return '<div class="month-nav" role="group" aria-label="Choose month">' +
    (prev ? '<button class="month-btn" data-month="' + prev + '" aria-label="Previous month">‹ ' + shortMonthLabel(prev) + '</button>'
      : '<span class="month-btn disabled">‹</span>') +
    '<strong class="month-current">' + monthLabel(state.currentMonth) + '</strong>' +
    (next ? '<button class="month-btn" data-month="' + next + '" aria-label="Next month">' + shortMonthLabel(next) + ' ›</button>'
      : '<span class="month-btn disabled">›</span>') +
    '</div>';
}

function txRow(t) {
  const cat = t.type === 'income' ? { name: 'Income', color: '#2e6b4f', icon: '+' } : categoryById(t.category);
  return '<li class="tx-row">' +
    '<span class="tx-icon" style="background:' + cat.color + '" aria-hidden="true">' + cat.icon + '</span>' +
    '<span class="tx-main"><span class="tx-desc">' + esc(t.description) + '</span>' +
    '<span class="tx-meta">' + fmtDate(t.date) + ' · ' + esc(cat.name) + '</span></span>' +
    '<span class="tx-amount ' + t.type + '">' + (t.type === 'income' ? '+' : '−') + moneyExact(t.amount) + '</span>' +
    '<button class="tx-delete" data-delete-tx="' + t.id + '" aria-label="Delete ' + esc(t.description) + '">×</button>' +
    '</li>';
}

function statCard(label, value, sub, tone) {
  return '<div class="stat ' + (tone || '') + '"><span class="stat-label">' + label + '</span>' +
    '<span class="stat-value">' + value + '</span><span class="stat-sub">' + sub + '</span></div>';
}

// ---- Dashboard ------------------------------------------------------------
export function renderDashboard(state) {
  const m = state.currentMonth;
  const income = monthIncome(state, m);
  const spending = monthSpending(state, m);
  const left = income - spending;
  const saveRate = pct(left, income);
  const byCat = monthSpendingByCategory(state, m);
  const parts = CATEGORIES.filter(function (c) { return byCat[c.id] > 0; })
    .map(function (c) { return { label: c.name, value: byCat[c.id], color: c.color }; })
    .sort(function (a, b) { return b.value - a.value; });
  const trend = state.months.map(function (mm) {
    return { label: shortMonthLabel(mm), income: monthIncome(state, mm), spending: monthSpending(state, mm) };
  });
  const txs = state.transactions[m].slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 6);
  const paid = (state.billsPaid[m] || []);
  const dueSoon = [];
  const today = m === '2026-11' ? 26 : 31;
  for (const b of BILLS) {
    if (!paid.includes(b.id) && b.day >= today - 2) dueSoon.push(b);
  }
  const topCats = parts.slice(0, 5);
  return monthNav(state) +
    '<section class="stats">' +
    statCard('Income', money(income), '3 sources · ' + monthLabel(m), 'good') +
    statCard('Spending', money(spending), pct(spending, income) + '% of income') +
    statCard('Left over', money(left), left >= 0 ? 'on track to save' : 'over budget this month', left >= 0 ? 'good' : 'bad') +
    statCard('Savings rate', saveRate + '%', 'goal: 15% of income', saveRate >= 15 ? 'good' : '') +
    '</section>' +
    '<div class="grid-2">' +
    '<section class="card"><h2>Where the money went</h2>' + donut(parts, 240) +
    '<ul class="legend">' + topCats.map(function (p) {
      return '<li><span class="dot" style="background:' + p.color + '"></span>' + esc(p.label) +
        ' <strong>' + money(p.value) + '</strong> <span class="muted">(' + pct(p.value, spending) + '%)</span></li>';
    }).join('') + '</ul><p><a class="link" href="#/budgets">See all budgets →</a></p></section>' +
    '<section class="card"><h2>Six months at a glance</h2>' + bars(trend, 520, 260) +
    '<p class="legend-inline"><span class="dot" style="background:#2e6b4f"></span> Income &nbsp; ' +
    '<span class="dot" style="background:#d9a441"></span> Spending</p>' +
    '<p>Spending has stayed under income for six months running. In ' + monthLabel(m) +
    ', the household kept ' + money(left) + ' of its income' +
    (m === '2026-11' ? ', with four days of the month still to go' : '') + '.</p></section>' +
    '</div>' +
    '<div class="grid-2">' +
    '<section class="card"><h2>Recent transactions</h2><ul class="tx-list">' +
    txs.map(txRow).join('') + '</ul><p><a class="link" href="#/transactions">All transactions →</a></p></section>' +
    '<section class="card"><h2>Bills coming up</h2>' +
    (dueSoon.length
      ? '<ul class="bill-list">' + dueSoon.map(function (b) {
        return '<li><span><strong>' + esc(b.name) + '</strong><br><span class="muted">Due ' +
          monthLabel(m).split(' ')[0] + ' ' + b.day + ' · ' + money(b.amount) + '</span></span>' +
          '<button class="btn small" data-pay-bill="' + b.id + '">Mark paid</button></li>';
      }).join('') + '</ul>'
      : '<p>Nothing due in the next few days. All November bills so far are paid — nice work.</p>') +
    '<p><a class="link" href="#/bills">All bills →</a></p></section>' +
    '</div>';
}

// ---- Transactions ---------------------------------------------------------
export function renderTransactions(state, query) {
  const m = state.currentMonth;
  const q = (query || '').trim().toLowerCase();
  let txs = state.transactions[m].slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  if (q) {
    txs = txs.filter(function (t) {
      return t.description.toLowerCase().includes(q) ||
        categoryById(t.category).name.toLowerCase().includes(q) ||
        String(t.amount).includes(q);
    });
  }
  const income = monthIncome(state, m);
  const spending = monthSpending(state, m);
  return monthNav(state) +
    '<section class="card"><h2>Add a transaction</h2>' +
    '<form id="add-tx" class="form-grid">' +
    '<label>Date<input type="date" name="date" value="2026-11-26" required></label>' +
    '<label>Description<input type="text" name="description" placeholder="e.g. GreenMart weekly shop" required maxlength="80"></label>' +
    '<label>Category<select name="category">' +
    CATEGORIES.map(function (c) { return '<option value="' + c.id + '">' + c.name + '</option>'; }).join('') +
    '</select></label>' +
    '<label>Amount ($)<input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required></label>' +
    '<label>Type<select name="type"><option value="expense">Expense</option><option value="income">Income</option></select></label>' +
    '<button class="btn primary" type="submit">Add transaction</button>' +
    '</form></section>' +
    '<section class="card"><h2>Transactions — ' + monthLabel(m) + '</h2>' +
    '<p class="muted">' + txs.length + ' transactions · ' + money(income) + ' in · ' + money(spending) + ' out</p>' +
    '<div class="search-row"><label for="tx-search">Search</label>' +
    '<input id="tx-search" type="search" placeholder="Search description, category or amount…" value="' + esc(query || '') + '"></div>' +
    (txs.length ? '<ul class="tx-list">' + txs.map(txRow).join('') + '</ul>'
      : '<p class="empty">No transactions match “' + esc(query || '') + '”. Try another word, or clear the search.</p>') +
    '</section>';
}

// ---- Budgets --------------------------------------------------------------
export function renderBudgets(state) {
  const m = state.currentMonth;
  const byCat = monthSpendingByCategory(state, m);
  const income = monthIncome(state, m);
  const rows = CATEGORIES.map(function (c) {
    const limit = state.budgets[c.id];
    const spent = byCat[c.id];
    const p = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
    const over = spent > limit;
    const tone = over ? 'over' : (p >= 85 ? 'warn' : 'ok');
    return '<li class="budget-row">' +
      '<span class="tx-icon" style="background:' + c.color + '" aria-hidden="true">' + c.icon + '</span>' +
      '<span class="budget-main"><span class="budget-name">' + c.name +
      ' <span class="muted">' + money(spent) + ' of ' + money(limit) + '</span></span>' +
      '<span class="bar"><span class="bar-fill ' + tone + '" style="width:' + p + '%"></span></span></span>' +
      '<span class="budget-pct ' + tone + '">' + p + '%</span>' +
      '<span class="budget-left">' + (over ? money(spent - limit) + ' over' : money(limit - spent) + ' left') + '</span>' +
      '<button class="btn small ghost" data-edit-budget="' + c.id + '">Edit limit</button>' +
      '</li>';
  }).join('');
  const totalLimit = Object.values(state.budgets).reduce(function (a, b) { return a + b; }, 0);
  const totalSpent = Object.values(byCat).reduce(function (a, b) { return a + b; }, 0);
  return monthNav(state) +
    '<section class="card"><h2>Budgets — ' + monthLabel(m) + '</h2>' +
    '<p>Planned spending: <strong>' + money(totalLimit) + '</strong> (' + pct(totalLimit, income) + '% of income) · ' +
    'spent so far: <strong>' + money(totalSpent) + '</strong> · ' +
    'remaining: <strong>' + money(Math.max(0, totalLimit - totalSpent)) + '</strong></p>' +
    '<ul class="budget-list">' + rows + '</ul>' +
    '<p class="muted">Limits are the household’s own plan, set at the start of the month. ' +
    'Tap “Edit limit” to change one — the dashboard and reports update at once.</p></section>';
}

// ---- Goals ----------------------------------------------------------------
export function renderGoals(state) {
  const cards = state.goals.map(function (g) {
    const p = Math.min(100, Math.round((g.saved / g.target) * 100));
    return '<article class="goal-card"><h3>' + esc(g.name) + '</h3>' +
      '<p class="muted">' + esc(g.note) + '</p>' +
      '<p class="goal-numbers"><strong>' + money(g.saved) + '</strong> of ' + money(g.target) +
      ' <span class="muted">(' + p + '%)</span></p>' +
      '<span class="bar big"><span class="bar-fill ok" style="width:' + p + '%"></span></span>' +
      '<p class="muted">' + money(g.target - g.saved) + ' to go · at $250 a month, about ' +
      Math.max(1, Math.ceil((g.target - g.saved) / 250)) + ' months left</p>' +
      '<form class="add-funds" data-goal="' + g.id + '">' +
      '<label>Add funds ($)<input type="number" name="amount" min="1" step="1" placeholder="100" required></label>' +
      '<button class="btn" type="submit">Add to goal</button></form></article>';
  }).join('');
  const totalSaved = state.goals.reduce(function (s, g) { return s + g.saved; }, 0);
  const totalTarget = state.goals.reduce(function (s, g) { return s + g.target; }, 0);
  return '<section class="card"><h2>Savings goals</h2>' +
    '<p><strong>' + money(totalSaved) + '</strong> saved across ' + state.goals.length +
    ' goals, of <strong>' + money(totalTarget) + '</strong> — ' + pct(totalSaved, totalTarget) + '% of the way there.</p></section>' +
    '<div class="grid-2">' + cards + '</div>' +
    '<section class="card"><h2>Start a new goal</h2>' +
    '<form id="add-goal" class="form-grid">' +
    '<label>Goal name<input type="text" name="name" placeholder="e.g. New bikes for the kids" required maxlength="60"></label>' +
    '<label>Target ($)<input type="number" name="target" min="1" step="1" placeholder="1000" required></label>' +
    '<label>Saved so far ($)<input type="number" name="saved" min="0" step="1" value="0"></label>' +
    '<label>Why this goal?<input type="text" name="note" placeholder="One line about what it is for" maxlength="120"></label>' +
    '<button class="btn primary" type="submit">Create goal</button></form></section>';
}

// ---- Bills ----------------------------------------------------------------
export function renderBills(state) {
  const m = state.currentMonth;
  const paid = state.billsPaid[m] || [];
  const rows = BILLS.map(function (b) {
    const isPaid = paid.includes(b.id);
    return '<li class="bill-row' + (isPaid ? ' paid' : '') + '">' +
      '<span class="tx-icon" style="background:' + categoryById(b.category).color + '" aria-hidden="true">' + categoryById(b.category).icon + '</span>' +
      '<span class="bill-main"><span class="bill-name">' + esc(b.name) + '</span>' +
      '<span class="muted">Due ' + monthLabel(m).split(' ')[0] + ' ' + b.day + ' · ' + (b.autopay ? 'Autopay on' : 'Pay manually') + '</span></span>' +
      '<span class="bill-amount">' + money(b.amount) + '</span>' +
      (isPaid
        ? '<span class="pill paid">Paid ✓</span>'
        : '<button class="btn small" data-pay-bill="' + b.id + '">Mark paid</button>') +
      '</li>';
  }).join('');
  const total = BILLS.reduce(function (s, b) { return s + b.amount; }, 0);
  const paidTotal = BILLS.filter(function (b) { return paid.includes(b.id); })
    .reduce(function (s, b) { return s + b.amount; }, 0);
  return monthNav(state) +
    '<section class="card"><h2>Recurring bills — ' + monthLabel(m) + '</h2>' +
    '<p><strong>' + money(paidTotal) + '</strong> of <strong>' + money(total) + '</strong> paid · ' +
    paid.length + ' of ' + BILLS.length + ' bills settled.</p>' +
    '<ul class="bill-list">' + rows + '</ul>' +
    '<p class="muted">Bills repeat every month. Marking one paid here also removes it from the dashboard’s “coming up” list.</p></section>';
}

// ---- Reports --------------------------------------------------------------
export function renderReports(state) {
  const trend = state.months.map(function (mm) {
    return { label: shortMonthLabel(mm), income: monthIncome(state, mm), spending: monthSpending(state, mm) };
  });
  const byCat = monthSpendingByCategory(state, state.currentMonth);
  const catRows = CATEGORIES.filter(function (c) { return byCat[c.id] > 0; })
    .sort(function (a, b) { return byCat[b.id] - byCat[a.id]; })
    .map(function (c) {
      const six = state.months.reduce(function (s, mm) {
        return s + monthSpendingByCategory(state, mm)[c.id];
      }, 0);
      return '<tr><td><span class="dot" style="background:' + c.color + '"></span> ' + c.name + '</td>' +
        '<td class="num">' + money(byCat[c.id]) + '</td>' +
        '<td class="num">' + money(Math.round(six / 6)) + '</td>' +
        '<td class="num">' + money(six) + '</td></tr>';
    }).join('');
  const monthRows = state.months.slice().reverse().map(function (mm) {
    const inc = monthIncome(state, mm), sp = monthSpending(state, mm);
    return '<tr><td>' + monthLabel(mm) + '</td><td class="num">' + money(inc) + '</td>' +
      '<td class="num">' + money(sp) + '</td><td class="num ' + (inc - sp >= 0 ? 'good-text' : 'bad-text') + '">' +
      (inc - sp >= 0 ? '+' : '−') + money(Math.abs(inc - sp)) + '</td>' +
      '<td class="num">' + pct(inc - sp, inc) + '%</td></tr>';
  }).join('');
  return monthNav(state) +
    '<section class="card"><h2>Income vs spending — six months</h2>' + bars(trend, 720, 280) +
    '<p class="legend-inline"><span class="dot" style="background:#2e6b4f"></span> Income &nbsp; ' +
    '<span class="dot" style="background:#d9a441"></span> Spending</p>' +
    '<p>The household has spent less than it earned in every one of the last six months. ' +
    'Average monthly surplus: <strong>' + money(trend.reduce(function (s, t) { return s + t.income - t.spending; }, 0) / 6) + '</strong>.</p></section>' +
    '<section class="card"><h2>Month by month</h2>' +
    '<div class="table-wrap"><table><thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spending</th><th class="num">Surplus</th><th class="num">Saved</th></tr></thead>' +
    '<tbody>' + monthRows + '</tbody></table></div></section>' +
    '<section class="card"><h2>Spending by category — ' + monthLabel(state.currentMonth) + '</h2>' +
    '<div class="table-wrap"><table><thead><tr><th>Category</th><th class="num">This month</th><th class="num">6-mo average</th><th class="num">6-mo total</th></tr></thead>' +
    '<tbody>' + catRows + '</tbody></table></div>' +
    '<p><button class="btn" id="export-csv">Download this month as CSV</button> ' +
    '<span class="muted">A plain CSV of every transaction in ' + monthLabel(state.currentMonth) + '.</span></p></section>';
}
