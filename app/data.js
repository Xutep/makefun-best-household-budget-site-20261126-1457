// Alder household budget: the data layer.
// One file owns the household's figures: the seed data for June–November
// 2026, the monthly category budgets, the savings goals, the recurring
// bills, and the tiny local store (localStorage) that keeps the user's own
// edits. Nothing here fetches anything: every figure the site shows comes
// from this file or from what the user typed in.

// A small deterministic generator so each month's transactions look like a
// real household's: the same merchants return, amounts wobble a little.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const HOUSEHOLD = {
  name: 'The Alder Household',
  members: ['Maya', 'Daniel', 'Sofia (9)', 'Leo (6)'],
  currency: 'USD',
  month: '2026-11',
};

export const CATEGORIES = [
  { id: 'housing', name: 'Housing', color: '#2e6b4f', icon: '⌂' },
  { id: 'groceries', name: 'Groceries', color: '#7a9b3d', icon: '◉' },
  { id: 'utilities', name: 'Utilities', color: '#3d7a9b', icon: '⚡' },
  { id: 'transport', name: 'Transport', color: '#8a6d3b', icon: '➤' },
  { id: 'dining', name: 'Dining out', color: '#b4552d', icon: '✦' },
  { id: 'kids', name: 'Kids & school', color: '#7b5ea7', icon: '✎' },
  { id: 'health', name: 'Health', color: '#4a9b8e', icon: '✚' },
  { id: 'entertainment', name: 'Entertainment', color: '#c98a2e', icon: '♪' },
  { id: 'clothing', name: 'Clothing', color: '#9b6b8a', icon: '✂' },
  { id: 'savings', name: 'Savings', color: '#2e6b4f', icon: '⬢' },
  { id: 'other', name: 'Other', color: '#8a8a7a', icon: '•' },
];

export function categoryById(id) {
  return CATEGORIES.find(function (c) { return c.id === id; }) || CATEGORIES[10];
}

// Monthly spending limits the household set for itself.
export const BUDGETS = {
  housing: 1850, groceries: 650, utilities: 260, transport: 380,
  dining: 220, kids: 300, health: 150, entertainment: 150,
  clothing: 120, savings: 1000, other: 200,
};

// Recurring monthly income.
export const INCOME_SOURCES = [
  { id: 'maya', name: "Maya's salary — Riverside Primary", amount: 3400, day: 1 },
  { id: 'daniel', name: "Daniel's salary — City General Hospital", amount: 3850, day: 15 },
  { id: 'tutoring', name: 'Weekend tutoring (Maya)', amount: 320, day: 20 },
];

// Recurring bills. `paid` is per month and lives in the store.
export const BILLS = [
  { id: 'rent', name: 'Rent — 14 Maple Court', amount: 1850, day: 1, category: 'housing', autopay: true },
  { id: 'electric', name: 'City Power — electricity', amount: 132, day: 12, category: 'utilities', autopay: false },
  { id: 'internet', name: 'Northlink broadband', amount: 79, day: 15, category: 'utilities', autopay: true },
  { id: 'water', name: 'City Water', amount: 46, day: 18, category: 'utilities', autopay: false },
  { id: 'phones', name: 'Mobile — family plan (4 lines)', amount: 120, day: 21, category: 'utilities', autopay: true },
  { id: 'gym', name: 'Riverside Gym — family', amount: 55, day: 25, category: 'health', autopay: false },
  { id: 'insurance', name: 'Home & contents insurance', amount: 210, day: 28, category: 'housing', autopay: true },
  { id: 'streaming', name: 'Streambox + music', amount: 24, day: 5, category: 'entertainment', autopay: true },
];

// Savings goals.
export const GOALS = [
  { id: 'emergency', name: 'Emergency fund', target: 10000, saved: 6400, note: 'Six months of essentials, for peace of mind.' },
  { id: 'holiday', name: 'Summer holiday — Lake District', target: 3000, saved: 1850, note: 'Two weeks by the lake, August 2027.' },
  { id: 'car', name: 'Replace the family car', target: 8000, saved: 4200, note: 'The old estate is on its last legs.' },
  { id: 'education', name: "Kids' education fund", target: 5000, saved: 2300, note: 'A little each month, for Sofia and Leo.' },
];

// Transaction templates: [day, description, category, base amount, wobble].
// Amounts wobble deterministically per month so no two months are identical.
const TEMPLATES = [
  [2, 'GreenMart weekly shop', 'groceries', 148, 22],
  [3, 'City Power — electricity', 'utilities', 132, 14],
  [4, 'Streambox + music', 'entertainment', 24, 0],
  [5, 'Bus passes — Maya & Daniel', 'transport', 96, 0],
  [6, 'GreenMart weekly shop', 'groceries', 152, 20],
  [7, 'Sofia piano lesson', 'kids', 45, 0],
  [8, 'Fuel — family car', 'transport', 58, 12],
  [9, 'The Corner Bakery — Saturday lunch', 'dining', 38, 10],
  [10, 'GreenMart weekly shop', 'groceries', 141, 24],
  [11, 'Pharmacy — prescriptions', 'health', 32, 18],
  [12, 'Leo football club fees', 'kids', 60, 0],
  [13, 'GreenMart weekly shop', 'groceries', 158, 18],
  [14, 'Cinema — family film night', 'entertainment', 46, 8],
  [15, 'Northlink broadband', 'utilities', 79, 0],
  [16, 'Fuel — family car', 'transport', 61, 11],
  [17, 'GreenMart weekly shop', 'groceries', 149, 21],
  [18, 'City Water', 'utilities', 46, 6],
  [19, 'School lunches — Sofia & Leo', 'kids', 84, 0],
  [20, 'Bella Italia — date night', 'dining', 64, 14],
  [21, 'Mobile — family plan', 'utilities', 120, 0],
  [22, 'GreenMart weekly shop', 'groceries', 155, 19],
  [23, 'Kids clothes — autumn sale', 'clothing', 74, 26],
  [24, 'Fuel — family car', 'transport', 57, 13],
  [25, 'Riverside Gym — family', 'health', 55, 0],
  [26, 'Takeaway — Friday pizza', 'dining', 34, 8],
];

const MONTHS = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];

function seedTransactions(month) {
  const mi = MONTHS.indexOf(month);
  const rand = mulberry32(202606 + mi * 97);
  const list = [];
  let n = 1;
  // Income first.
  for (const src of INCOME_SOURCES) {
    const amount = src.id === 'tutoring'
      ? src.amount + Math.round((rand() - 0.5) * 80)
      : src.amount;
    list.push({
      id: month + '-inc-' + src.id, date: month + '-' + String(src.day).padStart(2, '0'),
      description: src.name, category: 'income', amount, type: 'income',
    });
  }
  // Rent is a bill, recorded as an expense on the 1st.
  list.push({
    id: month + '-exp-rent', date: month + '-01',
    description: 'Rent — 14 Maple Court', category: 'housing', amount: 1850, type: 'expense',
  });
  for (const t of TEMPLATES) {
    // November is still in progress: only show transactions up to the 26th.
    if (month === '2026-11' && t[0] > 26) continue;
    const amount = Math.max(4, Math.round(t[3] + (rand() - 0.5) * 2 * t[4]));
    list.push({
      id: month + '-exp-' + String(n++).padStart(2, '0'),
      date: month + '-' + String(t[0]).padStart(2, '0'),
      description: t[1], category: t[2], amount, type: 'expense',
    });
  }
  // Monthly transfer to savings, on payday.
  list.push({
    id: month + '-exp-save', date: month + '-15',
    description: 'Transfer to savings', category: 'savings', amount: 1000, type: 'expense',
  });
  list.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  return list;
}

export function seedState() {
  const transactions = {};
  for (const m of MONTHS) transactions[m] = seedTransactions(m);
  return {
    version: 1,
    months: MONTHS,
    currentMonth: '2026-11',
    transactions,
    budgets: Object.assign({}, BUDGETS),
    goals: GOALS.map(function (g) { return Object.assign({}, g); }),
    billsPaid: { '2026-11': ['rent', 'electric', 'internet', 'water', 'phones', 'streaming'] },
    nextId: 1000,
  };
}

// ---- the store ------------------------------------------------------------
const KEY = 'alder-budget-v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && parsed.transactions) return parsed;
    }
  } catch (e) { /* corrupted store: fall through to the seed */ }
  const fresh = seedState();
  saveState(fresh);
  return fresh;
}

export function saveState(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
}

export function resetState() {
  const fresh = seedState();
  saveState(fresh);
  return fresh;
}

// ---- arithmetic -----------------------------------------------------------
export function monthIncome(state, month) {
  return state.transactions[month].reduce(function (sum, t) {
    return sum + (t.type === 'income' ? t.amount : 0);
  }, 0);
}

export function monthSpending(state, month) {
  return state.transactions[month].reduce(function (sum, t) {
    return sum + (t.type === 'expense' ? t.amount : 0);
  }, 0);
}

export function monthSpendingByCategory(state, month) {
  const out = {};
  for (const c of CATEGORIES) out[c.id] = 0;
  for (const t of state.transactions[month]) {
    if (t.type === 'expense' && out[t.category] !== undefined) out[t.category] += t.amount;
  }
  return out;
}

export function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function shortMonthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' });
}

export function money(n) {
  return '$' + Math.round(n).toLocaleString('en-US');
}

export function moneyExact(n) {
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function pct(part, whole) {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

export function uid(state) {
  return 'u' + String(state.nextId++);
}
