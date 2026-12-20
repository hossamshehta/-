import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDebtSummaryRows,
  buildMonthlyObligationRows,
  buildMonthlySummaryCSV,
  buildReminderItems,
  buildSixMonthForecast,
  buildSixMonthTrend,
  clampDueDay,
  computeCurrentBalance,
  computeMonthlyStats,
  computeWalletBalances,
  displayCurrency,
  formatDueCountdown,
  getPaidMonthsCount,
  getRemainingObligationAmount,
  shiftMonthKey,
} from './finance';
import { decryptBackupJSON, encryptBackupJSON, isEncryptedBackupEnvelope } from './security';
import type {
  BackupPayload,
  DebtPayment,
  DebtRecord,
  Obligation,
  ObligationPayment,
  Transaction,
  Wallet,
} from '../types/models';

const wallets: Wallet[] = [
  { id: 'w-cash', name: 'كاش', type: 'cash', initialBalance: 2000, createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'w-bank', name: 'البنك', type: 'bank', initialBalance: 8000, createdAt: '2026-01-01T00:00:00.000Z' },
];

const baseObligations: Obligation[] = [
  {
    id: 'ob-1',
    name: 'جمعية العائلة',
    type: 'jamiyya',
    amount: 2000,
    recipient: 'أم أحمد',
    dueDay: 5,
    totalMonths: 10,
    initialPaidMonths: 3,
    startMonth: '2026-09',
    payoutMonth: '2026-12',
    notes: '',
    createdAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'ob-2',
    name: 'قسط الموبايل',
    type: 'installment',
    amount: 1500,
    recipient: 'بي تك',
    dueDay: 31,
    totalMonths: 12,
    initialPaidMonths: 2,
    startMonth: '2026-10',
    payoutMonth: null,
    notes: '',
    createdAt: '2026-10-01T00:00:00.000Z',
  },
  {
    id: 'ob-3',
    name: 'فاتورة الإنترنت',
    type: 'bill',
    amount: 350,
    recipient: 'WE',
    dueDay: 20,
    totalMonths: null,
    initialPaidMonths: 0,
    startMonth: '2026-01',
    payoutMonth: null,
    notes: '',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

const baseTx: Transaction[] = [
  {
    id: 'tx-1',
    type: 'income',
    amount: 18000,
    category: 'راتب شهري',
    date: '2026-12-01',
    notes: 'راتب ديسمبر',
    walletId: 'w-bank',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'tx-2',
    type: 'expense',
    amount: 2000,
    category: 'جمعيات',
    date: '2026-12-05',
    notes: 'دفع جمعية العائلة',
    walletId: 'w-bank',
    obligationId: 'ob-1',
    obligationMonth: '2026-12',
    createdAt: '2026-12-05T09:00:00.000Z',
  },
  {
    id: 'tx-3',
    type: 'transfer',
    amount: 3000,
    category: 'تحويل بين المحافظ',
    date: '2026-12-08',
    notes: 'سحب نقدي',
    walletId: 'w-bank',
    toWalletId: 'w-cash',
    createdAt: '2026-12-08T10:00:00.000Z',
  },
  {
    id: 'tx-4',
    type: 'expense',
    amount: 1200,
    category: 'طعام ومشروبات',
    date: '2026-12-10',
    notes: 'بقالة',
    walletId: 'w-cash',
    createdAt: '2026-12-10T10:00:00.000Z',
  },
];

const basePayments: ObligationPayment[] = [
  {
    id: 'pay-1',
    obligationId: 'ob-1',
    monthKey: '2026-12',
    transactionId: 'tx-2',
    amount: 2000,
    paidAt: '2026-12-05',
    walletId: 'w-bank',
  },
  {
    id: 'pay-2-part',
    obligationId: 'ob-2',
    monthKey: '2026-12',
    transactionId: 'tx-partial',
    amount: 500,
    paidAt: '2026-12-15',
    walletId: 'w-cash',
  },
];

test('computeWalletBalances tracks income, expense, and net-zero transfers', () => {
  const summaries = computeWalletBalances(wallets, baseTx);
  const bank = summaries.find((s) => s.wallet.id === 'w-bank')!;
  const cash = summaries.find((s) => s.wallet.id === 'w-cash')!;
  assert.equal(bank.balance, 21000); // 8000 + 18000 - 2000 - 3000
  assert.equal(cash.balance, 3800);  // 2000 + 3000 - 1200
  assert.equal(computeCurrentBalance(wallets, baseTx), 24800);
});

test('clampDueDay handles short months including February leap and non-leap years', () => {
  assert.equal(clampDueDay(31, '2026-02'), 28);
  assert.equal(clampDueDay(31, '2024-02'), 29);
  assert.equal(clampDueDay(31, '2026-04'), 30);
});

test('shiftMonthKey crosses year boundaries accurately', () => {
  assert.equal(shiftMonthKey('2026-12', 1), '2027-01');
  assert.equal(shiftMonthKey('2026-01', -1), '2025-12');
});

test('partial obligation payments mark status partial and keep full-month count accurate', () => {
  assert.equal(getPaidMonthsCount(baseObligations[0], basePayments), 4);
  assert.equal(getPaidMonthsCount(baseObligations[1], basePayments), 2); // 500/1500 is NOT a full month
  assert.equal(getRemainingObligationAmount(baseObligations[1], basePayments), 14500);

  const rows = buildMonthlyObligationRows(baseObligations, basePayments, baseTx, '2026-12', '2026-12-20');
  const installment = rows.find((r) => r.obligation.id === 'ob-2')!;
  assert.equal(installment.status, 'partial');
  assert.equal(installment.paidForMonth, 500);
  assert.equal(installment.remainingForMonth, 1000);
});

test('computeMonthlyStats excludes transfers and counts partial payments', () => {
  const stats = computeMonthlyStats('2026-12', wallets, baseTx, baseObligations, basePayments, '2026-12-20');
  assert.equal(stats.income, 18000);
  assert.equal(stats.expense, 3200);
  assert.equal(stats.dueTotal, 3850);
  assert.equal(stats.duePaid, 2500);
  assert.equal(stats.dueRemaining, 1350);
  assert.equal(stats.expectedPayouts, 20000);
});

test('buildSixMonthTrend and buildSixMonthForecast produce 6 monthly points', () => {
  const trend = buildSixMonthTrend('2026-12', baseTx);
  assert.equal(trend.length, 6);
  assert.equal(trend[5].monthKey, '2026-12');
  assert.equal(trend[5].income, 18000);

  const forecast = buildSixMonthForecast('2026-12', 24800, baseObligations, basePayments, baseTx, '2026-12-20');
  assert.equal(forecast.length, 6);
  assert.equal(forecast[0].expectedPayouts, 20000);
  assert.equal(forecast[0].payoutNames.includes('جمعية العائلة'), true);
});

test('buildDebtSummaryRows and buildReminderItems compute due items accurately', () => {
  const debts: DebtRecord[] = [
    {
      id: 'd-1',
      direction: 'lent',
      personName: 'خالد',
      totalAmount: 1000,
      initialPaidAmount: 200,
      dueDate: '2026-12-22',
      notes: '',
      createdAt: '2026-12-01T00:00:00.000Z',
    },
  ];
  const dPays: DebtPayment[] = [
    {
      id: 'dp-1',
      debtId: 'd-1',
      amount: 300,
      paidAt: '2026-12-10',
      transactionId: 'tx-dp',
      notes: '',
    },
  ];
  const debtRows = buildDebtSummaryRows(debts, dPays, '2026-12-20');
  assert.equal(debtRows[0].paidAmount, 500);
  assert.equal(debtRows[0].remainingAmount, 500);
  assert.equal(debtRows[0].daysUntilDue, 2);

  const obRows = buildMonthlyObligationRows(baseObligations, basePayments, baseTx, '2026-12', '2026-12-20');
  const reminders = buildReminderItems(obRows, debtRows, 7);
  assert.ok(reminders.some((r) => r.kind === 'payout'));
  assert.ok(reminders.some((r) => r.kind === 'debt'));
  assert.ok(reminders.some((r) => r.kind === 'obligation' && r.severity === 'today'));
});

test('displayCurrency hides amounts cleanly when masked', () => {
  assert.equal(displayCurrency(5000, 'EGP', false), '5,000 ج.م');
  assert.equal(displayCurrency(5000, 'EGP', true), '••••• ج.م');
});

test('formatDueCountdown handles partial and proper Arabic plural days', () => {
  assert.equal(formatDueCountdown(0, 'partial'), 'مدفوع جزئياً');
  assert.equal(formatDueCountdown(-3, 'overdue'), 'متأخر منذ 3 أيام');
  assert.equal(formatDueCountdown(14, 'upcoming'), 'خلال 14 يوماً');
});

test('buildMonthlySummaryCSV includes partial payment columns', () => {
  const rows = buildMonthlyObligationRows(baseObligations, basePayments, baseTx, '2026-12', '2026-12-20');
  const csv = buildMonthlySummaryCSV(rows, 'EGP');
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('المدفوع هذا الشهر'));
  assert.ok(csv.includes('500'));
});

test('encryptBackupJSON and decryptBackupJSON round-trip with PBKDF2 + AES-GCM', async () => {
  const sample: BackupPayload = {
    version: 2,
    exportedAt: '2026-12-20T00:00:00.000Z',
    settings: { currency: 'EGP' },
    wallets,
    transactions: baseTx,
    obligations: baseObligations,
    obligationPayments: basePayments,
    debts: [],
    debtPayments: [],
  };
  const envelope = await encryptBackupJSON(sample, 'Secret@123');
  assert.equal(isEncryptedBackupEnvelope(envelope), true);
  const decrypted = (await decryptBackupJSON(envelope, 'Secret@123')) as BackupPayload;
  assert.equal(decrypted.wallets.length, 2);
  assert.equal(decrypted.transactions.length, 4);

  await assert.rejects(() => decryptBackupJSON(envelope, 'WrongPass'));
});
