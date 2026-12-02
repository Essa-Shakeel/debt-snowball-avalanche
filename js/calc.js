// Debt payoff simulation: snowball, avalanche or your own order. Pure math, no DOM.
import { round2, sum, parseDate, fmtDate, addMonths } from './fin.js';

export const MAX_MONTHS = 600;
export const STRATEGIES = ['snowball', 'avalanche', 'custom'];

/** First day of the current month as YYYY-MM-DD, used as the simulation start. */
export function monthStart(now = new Date()) {
  return fmtDate(new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1)));
}

/** Keep debts with a positive balance. APR arrives as a percent (19.99 means 19.99%). */
export function cleanDebts(debts) {
  return (debts || [])
    .map((d, i) => ({
      name: String(d.name || '').trim() || 'Debt ' + (i + 1),
      balance: round2(Math.max(0, Number(d.balance) || 0)),
      apr: Math.max(0, Number(d.apr) || 0) / 100,
      min: Math.max(0, Number(d.min) || 0),
      index: i,
    }))
    .filter((d) => d.balance > 0);
}

/** Payoff order. Snowball: smallest balance first. Avalanche: highest APR first. Custom: entry order. */
export function orderDebts(debts, strategy) {
  const list = [...debts];
  if (strategy === 'snowball') return list.sort((a, b) => a.balance - b.balance || a.index - b.index);
  if (strategy === 'avalanche') return list.sort((a, b) => b.apr - a.apr || a.balance - b.balance || a.index - b.index);
  return list.sort((a, b) => a.index - b.index);
}

/**
 * Month-by-month simulation. Each month: interest = balance x APR / 12 (rounded to cents),
 * every open debt gets its minimum (capped at its balance), and the rest of the budget
 * (extra plus minimums freed by cleared debts) goes to the first open debt in order.
 */
export function simulate(debts, extra, strategy = 'snowball') {
  const list = orderDebts(cleanDebts(debts), strategy);
  const n = list.length;
  const bal = list.map((d) => d.balance);
  const paid = list.map(() => 0);
  const cleared = list.map(() => null);
  const budget = sum(list.map((d) => d.min)) + Math.max(0, Number(extra) || 0);
  const belowInterest = list.filter((d) => d.min <= (d.balance * d.apr) / 12).map((d) => d.name);
  const series = [round2(sum(bal))];
  const open = () => bal.some((b) => b > 0);
  let interest = 0;
  let month = 0;

  while (open() && month < MAX_MONTHS) {
    month++;
    for (let i = 0; i < n; i++) {
      if (bal[i] <= 0) continue;
      const it = round2((bal[i] * list[i].apr) / 12);
      bal[i] = round2(bal[i] + it);
      interest = round2(interest + it);
    }
    let left = budget;
    for (let i = 0; i < n; i++) {
      if (bal[i] <= 0) continue;
      const p = Math.min(list[i].min, bal[i]);
      bal[i] = round2(bal[i] - p);
      paid[i] = round2(paid[i] + p);
      left = round2(left - p);
    }
    for (let i = 0; i < n && left > 0; i++) {
      if (bal[i] <= 0) continue;
      const p = Math.min(left, bal[i]);
      bal[i] = round2(bal[i] - p);
      paid[i] = round2(paid[i] + p);
      left = round2(left - p);
    }
    for (let i = 0; i < n; i++) if (bal[i] <= 0 && cleared[i] === null) cleared[i] = month;
    series.push(round2(sum(bal)));
  }

  const done = !open();
  const payoffOrder = list
    .map((d, i) => ({ name: d.name, month: cleared[i] }))
    .filter((x) => x.month !== null)
    .sort((a, b) => a.month - b.month)
    .map((x) => x.name);
  let warning = '';
  if (belowInterest.length) {
    warning = `Minimum is below the monthly interest on ${belowInterest.join(', ')}. That balance grows unless extra pays it down.`;
  }
  if (!done) warning = warning || 'These payments never clear the debts within 50 years.';

  return {
    strategy,
    months: done ? month : Infinity,
    totalInterest: interest,
    totalPaid: round2(sum(paid)),
    payoffOrder,
    series,
    belowInterest,
    warning,
  };
}

/** Run all three orders. debtFree is the YYYY-MM-DD of the last payment, counted from startDate. */
export function compare(debts, extra, startDate = monthStart()) {
  const start = parseDate(startDate);
  return STRATEGIES.map((s) => {
    const r = simulate(debts, extra, s);
    const debtFree = r.months > 0 && Number.isFinite(r.months) ? fmtDate(addMonths(start, r.months - 1)) : null;
    return { ...r, debtFree };
  });
}
