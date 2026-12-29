import type { DemoState } from '@/types';
import { examDue, examPaid, examTotal } from '@/lib/dental';
import { MONTHS, today } from '@/lib/format';

export const paymentsOn = (state: DemoState, prefix: string) =>
  state.exams.flatMap((e) => e.payments).filter((p) => p.date.startsWith(prefix)).reduce((s, p) => s + p.amount, 0);

/** Poslednjih `count` meseci, ključ YYYY-MM. */
export const lastMonths = (count: number) => {
  const [y, m] = today().split('-').map(Number);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(y, m - 1 - (count - 1 - i), 1);
    return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: MONTHS[d.getMonth()].slice(0, 3) };
  });
};

/** Naplaćeno i preostali dug za preglede obavljene u svakom mesecu. */
export const monthlyBilling = (state: DemoState, count = 6) =>
  lastMonths(count).map(({ key, label }) => {
    const exams = state.exams.filter((e) => e.date.startsWith(key));
    return { label, values: [exams.reduce((s, e) => s + Math.min(examPaid(e), examTotal(e)), 0), exams.reduce((s, e) => s + examDue(e), 0)] };
  });

export const totalDebt = (state: DemoState) => state.exams.reduce((s, e) => s + examDue(e), 0);
