// UI wiring for Debt Snowball vs Avalanche.
import { $, money, months, kpis, table, store, ready, readForm, writeForm, onInput, rowEditor } from './ui.js';
import { lineChart } from './chart.js';
import { compare } from './calc.js';

const saved = store('debt-snowball-avalanche');
const DEFAULTS = [
  { name: 'TD Visa', balance: 4820.17, apr: 20.99, min: 145 },
  { name: 'Rogers Bank Mastercard', balance: 1187.5, apr: 22.99, min: 36 },
  { name: 'Line of credit', balance: 6430, apr: 9.2, min: 65 },
  { name: 'Car loan', balance: 14260.36, apr: 7.49, min: 318.77 },
];
const state = saved.get({ extra: 250, debts: DEFAULTS });
const LABEL = { snowball: 'Snowball', avalanche: 'Avalanche', custom: 'Your order' };

const editor = rowEditor($('#debts'), {
  columns: [
    { key: 'name', label: 'Debt', type: 'text', placeholder: 'e.g. Credit card' },
    { key: 'balance', label: 'Balance ($)', type: 'number', min: 0 },
    { key: 'apr', label: 'APR (%)', type: 'number', min: 0 },
    { key: 'min', label: 'Minimum ($)', type: 'number', min: 0 },
  ],
  rows: state.debts,
  blank: { name: '', balance: 0, apr: 0, min: 0 },
  addLabel: '+ Add debt',
  onChange: () => render(),
});
writeForm($('#inputs'), { extra: state.extra });
onInput($('#inputs'), render);

// The date is the last payment month, written as YYYY-MM-DD by calc.js.
const monthYear = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-CA', { year: 'numeric', month: 'short', timeZone: 'UTC' });
const debtFree = (r) => (r.debtFree ? monthYear(r.debtFree) : r.months === Infinity ? 'Never' : 'No debt');

function render() {
  const debts = editor.get();
  const { extra } = readForm($('#inputs'));
  saved.set({ extra, debts });
  const rows = compare(debts, extra);
  const by = Object.fromEntries(rows.map((r) => [r.strategy, r]));
  const owed = debts.reduce((t, d) => t + Math.max(0, Number(d.balance) || 0), 0);
  const saving = by.snowball.totalInterest - by.avalanche.totalInterest;

  kpis($('#kpis'), [
    { label: 'Owed today', value: money(owed) },
    { label: 'Debt-free, avalanche', value: debtFree(by.avalanche), tone: 'main' },
    { label: 'Interest, avalanche', value: money(by.avalanche.totalInterest) },
    { label: 'Interest saved vs snowball', value: money(Math.max(0, saving)), tone: saving > 0.5 ? 'good' : '' },
  ]);

  const warning = rows.map((r) => r.warning).find(Boolean);
  $('#verdict').textContent = by.avalanche.months === 0
    ? 'Add a debt with a balance to see the payoff plan.'
    : warning || (saving > 0.5
      ? `Avalanche clears everything in ${months(by.avalanche.months)} and pays ${money(saving)} less interest than snowball. Snowball starts with the ${by.snowball.payoffOrder[0]}, which feels quicker but costs more.`
      : 'Both orders cost about the same interest here. Pick the one you will stick to.');

  table($('#table'), ['Strategy', 'Debt-free', 'Time', 'Total interest', 'Total paid', 'Payoff order'],
    rows.map((r) => [LABEL[r.strategy], debtFree(r), months(r.months), money(r.totalInterest), money(r.totalPaid), r.payoffOrder.join(', ') || 'None']),
    { num: [3, 4], highlight: [1] });

  // Strategies can finish in different months. A cleared plan stays at zero.
  const n = Math.max(...rows.map((r) => r.series.length));
  const pad = (a) => Array.from({ length: n }, (_, i) => (i < a.length ? a[i] : 0));
  lineChart($('#chart'), {
    labels: Array.from({ length: n }, (_, i) => String(i)),
    series: rows.map((r) => ({ name: LABEL[r.strategy], data: pad(r.series) })),
    y: (v) => money(v, 0),
  });
}

render();
ready();
