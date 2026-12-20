import type {
  CurrencyCode,
  DebtPayment,
  DebtRecord,
  Obligation,
  ObligationPayment,
  ObligationType,
  Transaction,
  Wallet,
} from '../types/models';
import { CURRENCY_META } from '../types/models';

export const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
] as const;

export type DueStatus = 'paid' | 'partial' | 'overdue' | 'today' | 'upcoming';

export interface MonthlyObligationRow {
  obligation: Obligation;
  monthKey: string;
  dueDate: string; // YYYY-MM-DD
  dueDayClamped: number;
  daysUntilDue: number;
  status: DueStatus;
  payments: ObligationPayment[];
  paidForMonth: number;
  remainingForMonth: number;
  paidMonthsCount: number;
  totalMonths: number | null;
  installmentNumber: number | null;
  isCompleted: boolean;
  isPayoutMonth: boolean;
  payoutAmount: number | null;
  payoutReceived: boolean;
  halfOfMonth: 'early' | 'late';
}

export interface MonthlyStats {
  monthKey: string;
  income: number;
  expense: number;
  net: number;
  dueTotal: number;
  duePaid: number;
  dueRemaining: number;
  expectedPayouts: number;
  projectedBalanceAfterDue: number;
  expenseByCategory: Array<{ category: string; amount: number; share: number }>;
}

export interface TrendMonthPoint {
  monthKey: string;
  shortLabel: string;
  income: number;
  expense: number;
  net: number;
}

export interface ForecastMonthPoint {
  monthKey: string;
  label: string;
  dueTotal: number;
  dueRemaining: number;
  expectedPayouts: number;
  payoutNames: string[];
  projectedNet: number;
  projectedEndBalance: number;
  obligationCount: number;
}

export interface WalletBalanceSummary {
  wallet: Wallet;
  balance: number;
  transactionCount: number;
}

export interface DebtSummaryRow {
  debt: DebtRecord;
  paidAmount: number;
  remainingAmount: number;
  isSettled: boolean;
  progressPct: number;
  payments: DebtPayment[];
  daysUntilDue: number | null;
}

export interface ReminderItem {
  id: string;
  kind: 'obligation' | 'debt' | 'payout';
  severity: 'overdue' | 'today' | 'soon' | 'payout';
  title: string;
  subtitle: string;
  amount: number;
  dateISO: string;
  daysUntil: number;
  obligationRow?: MonthlyObligationRow;
  debtRow?: DebtSummaryRow;
}

export function getTodayISO(referenceDate: Date = new Date()): string {
  const y = referenceDate.getFullYear();
  const m = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const d = String(referenceDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(referenceDate: Date = new Date()): string {
  return getTodayISO(referenceDate).slice(0, 7);
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const dt = new Date(y, m - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const monthIdx = Math.max(0, Math.min(11, Number(mStr) - 1));
  return `${ARABIC_MONTHS[monthIdx]} ${yStr}`;
}

export function formatShortMonthLabel(monthKey: string): string {
  const [, mStr] = monthKey.split('-');
  const monthIdx = Math.max(0, Math.min(11, Number(mStr) - 1));
  return ARABIC_MONTHS[monthIdx];
}

export function formatDateArabic(dateISO: string): string {
  const parts = dateISO.split('-');
  if (parts.length !== 3) return dateISO;
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (!y || !m || !d) return dateISO;
  return `${d} ${ARABIC_MONTHS[Math.max(0, Math.min(11, m - 1))]} ${y}`;
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const symbol = CURRENCY_META[currency]?.symbol ?? currency;
  const rounded = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(rounded);
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: Math.abs(abs % 1) > 0.004 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(abs);
  return rounded < -0.004 ? `− ${formatted} ${symbol}` : `${formatted} ${symbol}`;
}

export function displayCurrency(
  amount: number,
  currency: CurrencyCode,
  masked: boolean,
): string {
  if (masked) {
    const symbol = CURRENCY_META[currency]?.symbol ?? currency;
    return `••••• ${symbol}`;
  }
  return formatCurrency(amount, currency);
}

export function getDaysInMonth(monthKey: string): number {
  const [yStr, mStr] = monthKey.split('-');
  return new Date(Number(yStr), Number(mStr), 0).getDate();
}

export function clampDueDay(dueDay: number, monthKey: string): number {
  const maxDay = getDaysInMonth(monthKey);
  return Math.max(1, Math.min(maxDay, Math.round(dueDay)));
}

export function getDueDateForMonth(dueDay: number, monthKey: string): string {
  const day = clampDueDay(dueDay, monthKey);
  return `${monthKey}-${String(day).padStart(2, '0')}`;
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  const [fy, fm, fd] = fromISO.split('-').map(Number);
  const [ty, tm, td] = toISO.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function monthDiff(startMonth: string, targetMonth: string): number {
  const [sy, sm] = startMonth.split('-').map(Number);
  const [ty, tm] = targetMonth.split('-').map(Number);
  return (ty - sy) * 12 + (tm - sm);
}

export function roundMoney(value: number): number {
  return Math.round((Number.isFinite(value) ? value : 0) * 100) / 100;
}

/**
 * Total net balance across all wallets (transfers are net-zero).
 */
export function computeCurrentBalance(
  openingBalanceOrWallets: number | Wallet[],
  transactions: Transaction[],
): number {
  let total = 0;
  if (Array.isArray(openingBalanceOrWallets)) {
    for (const w of openingBalanceOrWallets) total += w.initialBalance;
  } else {
    total = Number.isFinite(openingBalanceOrWallets) ? openingBalanceOrWallets : 0;
  }

  for (const tx of transactions) {
    if (tx.type === 'income') total += tx.amount;
    else if (tx.type === 'expense') total -= tx.amount;
    // transfers move funds between wallets and do not change total balance
  }
  return roundMoney(total);
}

export function computeWalletBalances(
  wallets: Wallet[],
  transactions: Transaction[],
): WalletBalanceSummary[] {
  const balances = new Map<string, number>();
  const counts = new Map<string, number>();

  for (const w of wallets) {
    balances.set(w.id, w.initialBalance);
    counts.set(w.id, 0);
  }

  for (const tx of transactions) {
    if (tx.type === 'income' && tx.walletId && balances.has(tx.walletId)) {
      balances.set(tx.walletId, (balances.get(tx.walletId) ?? 0) + tx.amount);
      counts.set(tx.walletId, (counts.get(tx.walletId) ?? 0) + 1);
    } else if (tx.type === 'expense' && tx.walletId && balances.has(tx.walletId)) {
      balances.set(tx.walletId, (balances.get(tx.walletId) ?? 0) - tx.amount);
      counts.set(tx.walletId, (counts.get(tx.walletId) ?? 0) + 1);
    } else if (tx.type === 'transfer') {
      if (tx.walletId && balances.has(tx.walletId)) {
        balances.set(tx.walletId, (balances.get(tx.walletId) ?? 0) - tx.amount);
        counts.set(tx.walletId, (counts.get(tx.walletId) ?? 0) + 1);
      }
      if (tx.toWalletId && balances.has(tx.toWalletId)) {
        balances.set(tx.toWalletId, (balances.get(tx.toWalletId) ?? 0) + tx.amount);
        counts.set(tx.toWalletId, (counts.get(tx.toWalletId) ?? 0) + 1);
      }
    }
  }

  return wallets.map((wallet) => ({
    wallet,
    balance: roundMoney(balances.get(wallet.id) ?? wallet.initialBalance),
    transactionCount: counts.get(wallet.id) ?? 0,
  }));
}

/**
 * Computes how many months are FULLY paid for an obligation (supporting partial payments per month).
 */
export function getPaidMonthsCount(obligation: Obligation, payments: ObligationPayment[]): number {
  const byMonth = new Map<string, number>();
  for (const p of payments) {
    if (p.obligationId !== obligation.id) continue;
    byMonth.set(p.monthKey, roundMoney((byMonth.get(p.monthKey) ?? 0) + p.amount));
  }
  let fullyPaidMonths = 0;
  for (const paidSum of byMonth.values()) {
    if (paidSum >= obligation.amount - 0.004) {
      fullyPaidMonths += 1;
    }
  }
  return obligation.initialPaidMonths + fullyPaidMonths;
}

export function getTotalPaidAcrossAllPayments(
  obligation: Obligation,
  payments: ObligationPayment[],
): number {
  const trackedSum = payments
    .filter((p) => p.obligationId === obligation.id)
    .reduce((acc, p) => acc + p.amount, 0);
  return roundMoney(obligation.initialPaidMonths * obligation.amount + trackedSum);
}

export function getRemainingObligationAmount(
  obligation: Obligation,
  payments: ObligationPayment[],
): number | null {
  if (obligation.totalMonths === null) return null;
  const totalDue = obligation.totalMonths * obligation.amount;
  const totalPaid = getTotalPaidAcrossAllPayments(obligation, payments);
  return roundMoney(Math.max(0, totalDue - totalPaid));
}

export function isObligationActiveInMonth(
  obligation: Obligation,
  monthKey: string,
  payments: ObligationPayment[],
): boolean {
  const hasPaymentInMonth = payments.some(
    (p) => p.obligationId === obligation.id && p.monthKey === monthKey,
  );
  if (hasPaymentInMonth) return true;

  if (monthDiff(obligation.startMonth, monthKey) < 0) {
    return false;
  }

  if (obligation.totalMonths === null) {
    return true;
  }

  const paidMonths = getPaidMonthsCount(obligation, payments);
  if (paidMonths >= obligation.totalMonths) {
    return obligation.type === 'jamiyya' && obligation.payoutMonth === monthKey;
  }

  return true;
}

export function buildMonthlyObligationRows(
  obligations: Obligation[],
  payments: ObligationPayment[],
  transactions: Transaction[],
  monthKey: string,
  todayISO: string = getTodayISO(),
): MonthlyObligationRow[] {
  const rows: MonthlyObligationRow[] = [];

  for (const ob of obligations) {
    const monthPayments = payments.filter(
      (p) => p.obligationId === ob.id && p.monthKey === monthKey,
    );
    const paidForMonth = roundMoney(monthPayments.reduce((acc, p) => acc + p.amount, 0));
    const remainingForMonth = roundMoney(Math.max(0, ob.amount - paidForMonth));
    const isPayoutMonth = ob.type === 'jamiyya' && ob.payoutMonth === monthKey;
    const active = isObligationActiveInMonth(ob, monthKey, payments);
    if (!active && !isPayoutMonth) continue;

    const paidMonthsCount = getPaidMonthsCount(ob, payments);
    const isCompleted = ob.totalMonths !== null && paidMonthsCount >= ob.totalMonths;
    const dueDayClamped = clampDueDay(ob.dueDay, monthKey);
    const dueDate = getDueDateForMonth(ob.dueDay, monthKey);
    const daysUntilDue = diffDaysISO(todayISO, dueDate);

    let status: DueStatus;
    if (paidForMonth >= ob.amount - 0.004) {
      status = 'paid';
    } else if (paidForMonth > 0) {
      status = 'partial';
    } else if (daysUntilDue < 0) {
      status = 'overdue';
    } else if (daysUntilDue === 0) {
      status = 'today';
    } else {
      status = 'upcoming';
    }

    const installmentNumber =
      ob.totalMonths === null
        ? null
        : status === 'paid'
          ? Math.min(ob.totalMonths, paidMonthsCount)
          : Math.min(ob.totalMonths, paidMonthsCount + 1);

    const payoutAmount =
      ob.type === 'jamiyya'
        ? ob.payoutAmount && ob.payoutAmount > 0
          ? ob.payoutAmount
          : ob.totalMonths
            ? ob.totalMonths * ob.amount
            : ob.amount
        : null;

    const payoutReceived = isPayoutMonth
      ? transactions.some(
          (tx) => tx.obligationId === ob.id && tx.isPayout && tx.obligationMonth === monthKey,
        )
      : false;

    rows.push({
      obligation: ob,
      monthKey,
      dueDate,
      dueDayClamped,
      daysUntilDue,
      status,
      payments: monthPayments,
      paidForMonth,
      remainingForMonth,
      paidMonthsCount,
      totalMonths: ob.totalMonths,
      installmentNumber,
      isCompleted,
      isPayoutMonth,
      payoutAmount,
      payoutReceived,
      halfOfMonth: dueDayClamped <= 15 ? 'early' : 'late',
    });
  }

  return rows.sort((a, b) => {
    const statusOrder: Record<DueStatus, number> = {
      overdue: 0,
      today: 1,
      partial: 2,
      upcoming: 3,
      paid: 4,
    };
    if (statusOrder[a.status] !== statusOrder[b.status]) {
      return statusOrder[a.status] - statusOrder[b.status];
    }
    return a.dueDayClamped - b.dueDayClamped;
  });
}

export function computeMonthlyStats(
  monthKey: string,
  openingBalanceOrWallets: number | Wallet[],
  transactions: Transaction[],
  obligations: Obligation[],
  payments: ObligationPayment[],
  todayISO: string = getTodayISO(),
): MonthlyStats {
  const monthTx = transactions.filter((tx) => tx.date.startsWith(monthKey));
  let income = 0;
  let expense = 0;
  const catMap = new Map<string, number>();

  for (const tx of monthTx) {
    if (tx.type === 'income') {
      income += tx.amount;
    } else if (tx.type === 'expense') {
      expense += tx.amount;
      catMap.set(tx.category, (catMap.get(tx.category) ?? 0) + tx.amount);
    }
  }

  const rows = buildMonthlyObligationRows(obligations, payments, transactions, monthKey, todayISO);
  let dueTotal = 0;
  let duePaid = 0;
  let expectedPayouts = 0;

  for (const row of rows) {
    const shouldPay = !row.isCompleted || row.paidForMonth > 0;
    if (shouldPay) {
      dueTotal += row.obligation.amount;
      duePaid += Math.min(row.obligation.amount, row.paidForMonth);
    }
    if (row.isPayoutMonth && !row.payoutReceived && row.payoutAmount) {
      expectedPayouts += row.payoutAmount;
    }
  }

  const dueRemaining = roundMoney(Math.max(0, dueTotal - duePaid));
  const currentBalance = computeCurrentBalance(openingBalanceOrWallets, transactions);

  const expenseByCategory = Array.from(catMap.entries())
    .map(([category, amount]) => ({
      category,
      amount: roundMoney(amount),
      share: expense > 0 ? Math.round((amount / expense) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    monthKey,
    income: roundMoney(income),
    expense: roundMoney(expense),
    net: roundMoney(income - expense),
    dueTotal: roundMoney(dueTotal),
    duePaid: roundMoney(duePaid),
    dueRemaining,
    expectedPayouts: roundMoney(expectedPayouts),
    projectedBalanceAfterDue: roundMoney(currentBalance - dueRemaining + expectedPayouts),
    expenseByCategory,
  };
}

export function buildSixMonthTrend(
  endMonthKey: string,
  transactions: Transaction[],
): TrendMonthPoint[] {
  const points: TrendMonthPoint[] = [];
  for (let i = -5; i <= 0; i++) {
    const mk = shiftMonthKey(endMonthKey, i);
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      if (!tx.date.startsWith(mk)) continue;
      if (tx.type === 'income') income += tx.amount;
      else if (tx.type === 'expense') expense += tx.amount;
    }
    points.push({
      monthKey: mk,
      shortLabel: formatShortMonthLabel(mk),
      income: roundMoney(income),
      expense: roundMoney(expense),
      net: roundMoney(income - expense),
    });
  }
  return points;
}

export function buildSixMonthForecast(
  startMonthKey: string,
  currentBalance: number,
  obligations: Obligation[],
  payments: ObligationPayment[],
  transactions: Transaction[],
  todayISO: string = getTodayISO(),
): ForecastMonthPoint[] {
  const points: ForecastMonthPoint[] = [];
  let runningBalance = currentBalance;

  for (let i = 0; i < 6; i++) {
    const mk = shiftMonthKey(startMonthKey, i);
    const rows = buildMonthlyObligationRows(obligations, payments, transactions, mk, todayISO);
    let dueTotal = 0;
    let dueRemaining = 0;
    let expectedPayouts = 0;
    const payoutNames: string[] = [];
    let obligationCount = 0;

    for (const row of rows) {
      const shouldPay = !row.isCompleted || row.paidForMonth > 0;
      if (shouldPay) {
        dueTotal += row.obligation.amount;
        dueRemaining += row.remainingForMonth;
        obligationCount += 1;
      }
      if (row.isPayoutMonth && !row.payoutReceived && row.payoutAmount) {
        expectedPayouts += row.payoutAmount;
        payoutNames.push(row.obligation.name);
      }
    }

    const projectedNet = roundMoney(expectedPayouts - dueRemaining);
    runningBalance = roundMoney(runningBalance + projectedNet);

    points.push({
      monthKey: mk,
      label: formatMonthLabel(mk),
      dueTotal: roundMoney(dueTotal),
      dueRemaining: roundMoney(dueRemaining),
      expectedPayouts: roundMoney(expectedPayouts),
      payoutNames,
      projectedNet,
      projectedEndBalance: runningBalance,
      obligationCount,
    });
  }

  return points;
}

export function buildDebtSummaryRows(
  debts: DebtRecord[],
  debtPayments: DebtPayment[],
  todayISO: string = getTodayISO(),
): DebtSummaryRow[] {
  return debts
    .map((debt) => {
      const list = debtPayments
        .filter((p) => p.debtId === debt.id)
        .sort((a, b) => b.paidAt.localeCompare(a.paidAt));
      const tracked = list.reduce((acc, p) => acc + p.amount, 0);
      const paidAmount = roundMoney(debt.initialPaidAmount + tracked);
      const remainingAmount = roundMoney(Math.max(0, debt.totalAmount - paidAmount));
      const isSettled = remainingAmount <= 0.004;
      const progressPct =
        debt.totalAmount > 0 ? Math.min(100, Math.round((paidAmount / debt.totalAmount) * 100)) : 100;
      const daysUntilDue = debt.dueDate ? diffDaysISO(todayISO, debt.dueDate) : null;

      return {
        debt,
        paidAmount,
        remainingAmount,
        isSettled,
        progressPct,
        payments: list,
        daysUntilDue,
      };
    })
    .sort((a, b) => {
      if (a.isSettled !== b.isSettled) return a.isSettled ? 1 : -1;
      if (a.daysUntilDue !== null && b.daysUntilDue !== null) return a.daysUntilDue - b.daysUntilDue;
      if (a.daysUntilDue !== null) return -1;
      if (b.daysUntilDue !== null) return 1;
      return b.remainingAmount - a.remainingAmount;
    });
}

export function buildReminderItems(
  obligationRows: MonthlyObligationRow[],
  debtRows: DebtSummaryRow[],
  windowDays: number = 7,
): ReminderItem[] {
  const items: ReminderItem[] = [];

  for (const row of obligationRows) {
    if (row.isPayoutMonth && !row.payoutReceived) {
      items.push({
        id: `rem-payout-${row.obligation.id}-${row.monthKey}`,
        kind: 'payout',
        severity: 'payout',
        title: `قبض ${row.obligation.name}`,
        subtitle: row.obligation.recipient,
        amount: row.payoutAmount ?? row.obligation.amount,
        dateISO: row.dueDate,
        daysUntil: row.daysUntilDue,
        obligationRow: row,
      });
    }

    if (row.status === 'paid' || row.isCompleted) continue;

    if (row.daysUntilDue < 0) {
      items.push({
        id: `rem-ob-${row.obligation.id}-${row.monthKey}`,
        kind: 'obligation',
        severity: 'overdue',
        title: row.obligation.name,
        subtitle: row.status === 'partial' ? `سداد جزئي · ${row.obligation.recipient}` : row.obligation.recipient,
        amount: row.remainingForMonth,
        dateISO: row.dueDate,
        daysUntil: row.daysUntilDue,
        obligationRow: row,
      });
    } else if (row.daysUntilDue === 0) {
      items.push({
        id: `rem-ob-${row.obligation.id}-${row.monthKey}`,
        kind: 'obligation',
        severity: 'today',
        title: row.obligation.name,
        subtitle: row.obligation.recipient,
        amount: row.remainingForMonth,
        dateISO: row.dueDate,
        daysUntil: 0,
        obligationRow: row,
      });
    } else if (row.daysUntilDue <= windowDays) {
      items.push({
        id: `rem-ob-${row.obligation.id}-${row.monthKey}`,
        kind: 'obligation',
        severity: 'soon',
        title: row.obligation.name,
        subtitle: row.obligation.recipient,
        amount: row.remainingForMonth,
        dateISO: row.dueDate,
        daysUntil: row.daysUntilDue,
        obligationRow: row,
      });
    }
  }

  for (const d of debtRows) {
    if (d.isSettled || d.daysUntilDue === null) continue;
    if (d.daysUntilDue <= windowDays) {
      items.push({
        id: `rem-debt-${d.debt.id}`,
        kind: 'debt',
        severity: d.daysUntilDue < 0 ? 'overdue' : d.daysUntilDue === 0 ? 'today' : 'soon',
        title: `${d.debt.direction === 'lent' ? 'تحصيل من' : 'سداد إلى'} ${d.debt.personName}`,
        subtitle: d.debt.direction === 'lent' ? 'سلفة لك عند الغير' : 'دين عليك للغير',
        amount: d.remainingAmount,
        dateISO: d.debt.dueDate!,
        daysUntil: d.daysUntilDue,
        debtRow: d,
      });
    }
  }

  const order: Record<ReminderItem['severity'], number> = {
    overdue: 0,
    today: 1,
    payout: 2,
    soon: 3,
  };
  return items.sort((a, b) => {
    if (order[a.severity] !== order[b.severity]) return order[a.severity] - order[b.severity];
    return a.daysUntil - b.daysUntil;
  });
}

export function getObligationCategory(type: ObligationType): string {
  switch (type) {
    case 'jamiyya':
      return 'جمعيات';
    case 'installment':
      return 'أقساط';
    case 'bill':
      return 'فواتير وخدمات';
  }
}

function formatArabicDaysPhrase(days: number): string {
  const abs = Math.abs(days);
  if (abs === 1) return 'يوم';
  if (abs === 2) return 'يومين';
  if (abs >= 3 && abs <= 10) return `${abs} أيام`;
  return `${abs} يوماً`;
}

export function formatDueCountdown(daysUntilDue: number, status: DueStatus): string {
  if (status === 'paid') return 'تم الدفع';
  if (status === 'partial') return 'مدفوع جزئياً';
  if (daysUntilDue === 0) return 'مستحق اليوم';
  if (daysUntilDue === -1) return 'متأخر بيوم';
  if (daysUntilDue === -2) return 'متأخر بيومين';
  if (daysUntilDue < -2) return `متأخر منذ ${formatArabicDaysPhrase(daysUntilDue)}`;
  if (daysUntilDue === 1) return 'مستحق غداً';
  if (daysUntilDue === 2) return 'خلال يومين';
  return `خلال ${formatArabicDaysPhrase(daysUntilDue)}`;
}

export function buildMonthlySummaryCSV(
  rows: MonthlyObligationRow[],
  currency: CurrencyCode,
): string {
  const header = [
    'الالتزام',
    'النوع',
    'الجهة المستلمة',
    'تاريخ الاستحقاق',
    'المبلغ الكلي',
    'المدفوع هذا الشهر',
    'المتبقي',
    'العملة',
    'الأشهر المكتملة',
    'الحالة',
  ];
  const typeLabel: Record<ObligationType, string> = {
    jamiyya: 'جمعية',
    installment: 'قسط',
    bill: 'فاتورة',
  };
  const statusLabel: Record<DueStatus, string> = {
    paid: 'مدفوع',
    partial: 'مدفوع جزئياً',
    overdue: 'متأخر',
    today: 'مستحق اليوم',
    upcoming: 'قادم',
  };
  const escape = (val: string | number) => {
    const str = String(val).replaceAll('"', '""');
    return `"${str}"`;
  };
  const lines = [header.map(escape).join(',')];
  for (const r of rows) {
    const progress = r.totalMonths === null ? 'متكرر' : `${r.paidMonthsCount}/${r.totalMonths}`;
    lines.push(
      [
        r.obligation.name,
        typeLabel[r.obligation.type],
        r.obligation.recipient,
        r.dueDate,
        r.obligation.amount,
        r.paidForMonth,
        r.remainingForMonth,
        currency,
        progress,
        statusLabel[r.status],
      ]
        .map(escape)
        .join(','),
    );
  }
  return `\uFEFF${lines.join('\r\n')}`;
}
