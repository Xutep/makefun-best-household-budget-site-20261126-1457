// Alder budget site: the router and the controls.
// Hash routes: #/ dashboard, #/transactions, #/budgets, #/goals,
// #/bills, #/reports. Every control on a page writes through the store in
// data.js and re-renders, so the page you see is always the saved state.

import { loadState, saveState, resetState, uid, monthLabel } from './data.js';
import {
  renderDashboard, renderTransactions, renderBudgets,
  renderGoals, renderBills, renderReports,
} from './views.js';

const state = loadState();
const view = document.getElementById('view');
const navLinks = Array.from(document.querySelectorAll('.nav-link'));
let searchQuery = '';

function route() {
  const hash = location.hash || '#/';
  const page = hash.replace(/^#\//, '').split('?')[0] || '';
  let html;
  if (page === 'transactions') html = renderTransactions(state, searchQuery);
  else if (page === 'budgets') html = renderBudgets(state);
  else if (page === 'goals') html = renderGoals(state);
  else if (page === 'bills') html = renderBills(state);
  else if (page === 'reports') html = renderReports(state);
  else html = renderDashboard(state);
  view.innerHTML = html;
  for (const a of navLinks) {
    const target = a.getAttribute('href').replace(/^#\//, '');
    a.classList.toggle('active', target === page || (target === '' && page === ''));
    if (a.classList.contains('active')) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  window.scrollTo(0, 0);
  wire();
}

function wire() {
  // Month switching.
  for (const btn of view.querySelectorAll('[data-month]')) {
    btn.addEventListener('click', function () {
      state.currentMonth = btn.getAttribute('data-month');
      saveState(state);
      route();
    });
  }
  // Delete a transaction.
  for (const btn of view.querySelectorAll('[data-delete-tx]')) {
    btn.addEventListener('click', function () {
      const id = btn.getAttribute('data-delete-tx');
      state.transactions[state.currentMonth] =
        state.transactions[state.currentMonth].filter(function (t) { return t.id !== id; });
      saveState(state);
      route();
    });
  }
  // Mark a bill paid.
  for (const btn of view.querySelectorAll('[data-pay-bill]')) {
    btn.addEventListener('click', function () {
      const id = btn.getAttribute('data-pay-bill');
      const paid = state.billsPaid[state.currentMonth] || (state.billsPaid[state.currentMonth] = []);
      if (!paid.includes(id)) paid.push(id);
      saveState(state);
      route();
    });
  }
  // Edit a budget limit.
  for (const btn of view.querySelectorAll('[data-edit-budget]')) {
    btn.addEventListener('click', function () {
      const id = btn.getAttribute('data-edit-budget');
      const current = state.budgets[id];
      const answer = window.prompt('Monthly limit for this category ($):', String(current));
      if (answer === null) return;
      const value = Math.round(Number(answer));
      if (Number.isFinite(value) && value >= 0) {
        state.budgets[id] = value;
        saveState(state);
        route();
      } else {
        window.alert('Please enter a whole number of dollars, 0 or more.');
      }
    });
  }
  // Add a transaction.
  const addTx = document.getElementById('add-tx');
  if (addTx) {
    addTx.addEventListener('submit', function (ev) {
      ev.preventDefault();
      const data = new FormData(addTx);
      const amount = Number(data.get('amount'));
      if (!Number.isFinite(amount) || amount <= 0) {
        window.alert('Please enter an amount above $0.');
        return;
      }
      const date = String(data.get('date'));
      const month = date.slice(0, 7);
      if (!state.transactions[month]) state.transactions[month] = [];
      state.transactions[month].push({
        id: uid(state),
        date,
        description: String(data.get('description')).trim(),
        category: String(data.get('category')),
        amount: Math.round(amount * 100) / 100,
        type: String(data.get('type')),
      });
      state.currentMonth = month;
      saveState(state);
      location.hash = '#/transactions';
      route();
    });
  }
  // Live search on the transactions page.
  const search = document.getElementById('tx-search');
  if (search) {
    search.addEventListener('input', function () {
      searchQuery = search.value;
      const pos = search.selectionStart;
      route();
      const again = document.getElementById('tx-search');
      if (again) { again.focus(); again.setSelectionRange(pos, pos); }
    });
  }
  // Add funds to a goal.
  for (const form of view.querySelectorAll('form.add-funds')) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      const amount = Number(new FormData(form).get('amount'));
      if (!Number.isFinite(amount) || amount <= 0) {
        window.alert('Please enter an amount above $0.');
        return;
      }
      const goal = state.goals.find(function (g) { return g.id === form.getAttribute('data-goal'); });
      if (goal) {
        goal.saved = Math.round((goal.saved + amount) * 100) / 100;
        saveState(state);
        route();
      }
    });
  }
  // Create a goal.
  const addGoal = document.getElementById('add-goal');
  if (addGoal) {
    addGoal.addEventListener('submit', function (ev) {
      ev.preventDefault();
      const data = new FormData(addGoal);
      const target = Number(data.get('target'));
      const saved = Number(data.get('saved')) || 0;
      if (!Number.isFinite(target) || target <= 0) {
        window.alert('Please enter a target above $0.');
        return;
      }
      state.goals.push({
        id: uid(state),
        name: String(data.get('name')).trim(),
        target: Math.round(target),
        saved: Math.round(saved),
        note: String(data.get('note')).trim() || 'A new goal for the household.',
      });
      saveState(state);
      route();
    });
  }
  // Export the month as CSV.
  const csvBtn = document.getElementById('export-csv');
  if (csvBtn) {
    csvBtn.addEventListener('click', function () {
      const m = state.currentMonth;
      const rows = [['Date', 'Description', 'Category', 'Type', 'Amount (USD)']];
      for (const t of state.transactions[m]) {
        rows.push([t.date, '"' + t.description.replace(/"/g, '""') + '"', t.category, t.type, t.amount.toFixed(2)]);
      }
      const blob = new Blob([rows.map(function (r) { return r.join(','); }).join('\n')], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'alder-budget-' + m + '.csv';
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }
}

// Reset the demo data, from the footer.
document.getElementById('reset-data').addEventListener('click', function () {
  if (window.confirm('Reset everything back to the November 2026 example data? Your own entries will be lost.')) {
    const fresh = resetState();
    state.currentMonth = fresh.currentMonth;
    state.transactions = fresh.transactions;
    state.budgets = fresh.budgets;
    state.goals = fresh.goals;
    state.billsPaid = fresh.billsPaid;
    state.nextId = fresh.nextId;
    location.hash = '#/';
    route();
  }
});

document.getElementById('year').textContent = String(new Date().getFullYear());
document.getElementById('month-note').textContent =
  'Showing ' + monthLabel(state.currentMonth) + ' · figures in US dollars';

window.addEventListener('hashchange', route);
route();
