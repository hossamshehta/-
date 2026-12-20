import React from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  Check,
  Gift,
  Landmark,
  Plus,
  Smartphone,
  Undo2,
  Wallet as WalletIcon,
} from 'lucide-react';
import type { ActiveTab, CurrencyCode, Transaction, Wallet, WalletType } from '../types/models';
import { OBLIGATION_TYPE_LABELS, WALLET_TYPE_LABELS } from '../types/models';
import type {
  MonthlyObligationRow,
  MonthlyStats,
  TrendMonthPoint,
  WalletBalanceSummary,
} from '../utils/finance';
import {
  displayCurrency,
  formatDateArabic,
  formatDueCountdown,
  formatMonthLabel,
  shiftMonthKey,
} from '../utils/finance';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { TrendChart } from '../components/TrendChart';

interface DashboardViewProps {
  monthKey: string;
  onChangeMonth: (next: string) => void;
  currency: CurrencyCode;
  masked: boolean;
  currentBalance: number;
  walletSummaries: WalletBalanceSummary[];
  stats: MonthlyStats;
  trendPoints: TrendMonthPoint[];
  obligationRows: MonthlyObligationRow[];
  recentTransactions: Transaction[];
  onQuickAddTransaction: (defaultType?: 'income' | 'expense' | 'transfer') => void;
  onAddObligation: () => void;
  onAddWallet: () => void;
  onPayObligation: (row: MonthlyObligationRow) => void;
  onUnmarkPaid: (row: MonthlyObligationRow) => void;
  onRecordPayout: (row: MonthlyObligationRow) => void;
  onNavigate: (tab: ActiveTab) => void;
}

function getWalletIcon(type: WalletType) {
  switch (type) {
    case 'cash':
      return Banknote;
    case 'bank':
      return Landmark;
    case 'ewallet':
      return Smartphone;
    default:
      return WalletIcon;
  }
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  monthKey,
  onChangeMonth,
  currency,
  masked,
  currentBalance,
  walletSummaries,
  stats,
  trendPoints,
  obligationRows,
  recentTransactions,
  onQuickAddTransaction,
  onAddObligation,
  onAddWallet,
  onPayObligation,
  onUnmarkPaid,
  onRecordPayout,
  onNavigate,
}) => {
  const unpaidRows = obligationRows.filter((r) => r.status !== 'paid' && !r.isCompleted);
  const upcomingSlice = (unpaidRows.length > 0 ? unpaidRows : obligationRows).slice(0, 5);
  const payoutRows = obligationRows.filter((r) => r.isPayoutMonth && !r.payoutReceived);

  const dueProgressPct =
    stats.dueTotal > 0 ? Math.min(100, Math.round((stats.duePaid / stats.dueTotal) * 100)) : 100;
  const ringRadius = 30;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - dueProgressPct / 100);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111D18] dark:text-[#ECF3F0]">
            لوحة التحكم
          </h1>
          <p className="mt-1 text-sm text-[#55645E] dark:text-[#93A69F]">
            ملخص المحافظ والتزامات {formatMonthLabel(monthKey)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <MonthSwitcher
            monthKey={monthKey}
            onChange={onChangeMonth}
            shiftMonth={shiftMonthKey}
          />
          <button
            type="button"
            onClick={onAddObligation}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E3E9E6] bg-white px-4 py-2 text-sm font-semibold text-[#111D18] transition-colors hover:bg-[#F0F4F2] dark:border-[#24322D] dark:bg-[#151F1C] dark:text-[#ECF3F0] dark:hover:bg-[#1D2B26] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة التزام</span>
          </button>
        </div>
      </div>

      {/* Hero Balance Anchor + Monthly Stats */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="flex flex-col justify-between rounded-2xl bg-[#0D6B58] p-6 text-white lg:col-span-5 dark:bg-[#134B3F]">
          <div>
            <p className="text-sm font-medium text-white/80">إجمالي الرصيد عبر المحافظ</p>
            <p
              data-testid="current-balance"
              className="mt-2 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl"
            >
              {displayCurrency(currentBalance, currency, masked)}
            </p>
            <p className="mt-2 text-xs text-white/75 tabular-nums">
              المتوقع بعد سداد التزامات الشهر: {displayCurrency(stats.projectedBalanceAfterDue, currency, masked)}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onQuickAddTransaction('income')}
              className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl bg-white px-2.5 py-2 text-xs font-semibold text-[#0D6B58] transition-colors hover:bg-[#E9F3F0] whitespace-nowrap"
            >
              <ArrowDownLeft className="h-3.5 w-3.5 shrink-0" />
              <span>دخل</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickAddTransaction('expense')}
              className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl bg-white/15 px-2.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/25 whitespace-nowrap"
            >
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              <span>مصروف</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickAddTransaction('transfer')}
              className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl bg-white/15 px-2.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/25 whitespace-nowrap"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
              <span>تحويل</span>
            </button>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E3E9E6] bg-white p-5 dark:border-[#24322D] dark:bg-[#151F1C]">
            <p className="text-sm font-medium text-[#55645E] dark:text-[#93A69F]">دخل الشهر</p>
            <div>
              <p
                data-testid="monthly-income"
                className="text-xl font-bold text-[#0D6B58] tabular-nums dark:text-[#2EB094]"
              >
                {displayCurrency(stats.income, currency, masked)}
              </p>
              <p className="mt-1 text-xs text-[#64756E] tabular-nums dark:text-[#869A93]">
                الصافي: {displayCurrency(stats.net, currency, masked)}
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E3E9E6] bg-white p-5 dark:border-[#24322D] dark:bg-[#151F1C]">
            <p className="text-sm font-medium text-[#55645E] dark:text-[#93A69F]">مصروفات الشهر</p>
            <div>
              <p
                data-testid="monthly-expense"
                className="text-xl font-bold text-[#B91C1C] tabular-nums dark:text-[#F87171]"
              >
                {displayCurrency(stats.expense, currency, masked)}
              </p>
              <p className="mt-1 text-xs text-[#64756E] dark:text-[#869A93]">
                بدون التحويلات الداخلية
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E3E9E6] bg-white p-5 sm:flex-col sm:items-start dark:border-[#24322D] dark:bg-[#151F1C]">
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#55645E] dark:text-[#93A69F]">متبقي الالتزامات</p>
              <p className="mt-2 text-xl font-bold text-[#111D18] tabular-nums dark:text-[#ECF3F0]">
                {displayCurrency(stats.dueRemaining, currency, masked)}
              </p>
              <p className="mt-1 text-xs text-[#64756E] tabular-nums dark:text-[#869A93]">
                المسدد: {displayCurrency(stats.duePaid, currency, masked)}
              </p>
            </div>
            <div className="relative flex h-[72px] w-[72px] shrink-0 items-center justify-center sm:hidden lg:flex">
              <svg className="h-[72px] w-[72px] -rotate-90" viewBox="0 0 72 72" aria-hidden="true">
                <circle
                  cx="36"
                  cy="36"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-[#E6ECE9] dark:text-[#23322D]"
                />
                <circle
                  cx="36"
                  cy="36"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="text-[#0D6B58] transition-all duration-300 dark:text-[#2EB094]"
                />
              </svg>
              <span className="absolute text-xs font-bold text-[#111D18] tabular-nums dark:text-[#ECF3F0]">
                {dueProgressPct}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Wallet Balances Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#111D18] dark:text-[#ECF3F0]">المحافظ والحسابات</h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onQuickAddTransaction('transfer')}
              className="text-xs font-semibold text-[#0D6B58] hover:underline dark:text-[#2EB094] whitespace-nowrap"
            >
              تحويل بين المحافظ
            </button>
            <button
              type="button"
              onClick={onAddWallet}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4B5C55] hover:text-[#111D18] dark:text-[#9CB0A8] dark:hover:text-[#ECF3F0] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>محفظة</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {walletSummaries.map(({ wallet, balance }) => {
            const Icon = getWalletIcon(wallet.type);
            return (
              <div
                key={wallet.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E3E9E6] bg-white px-4 py-3.5 dark:border-[#24322D] dark:bg-[#151F1C]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDF3F0] text-[#0D6B58] dark:bg-[#1C2A25] dark:text-[#2EB094]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#111D18] dark:text-[#ECF3F0]">
                      {wallet.name}
                    </p>
                    <p className="text-[11px] text-[#64756E] dark:text-[#869A93]">
                      {WALLET_TYPE_LABELS[wallet.type]}
                    </p>
                  </div>
                </div>
                <p
                  className={`shrink-0 text-sm font-bold tabular-nums whitespace-nowrap ${
                    balance < 0
                      ? 'text-[#B91C1C] dark:text-[#F87171]'
                      : 'text-[#111D18] dark:text-[#ECF3F0]'
                  }`}
                >
                  {displayCurrency(balance, currency, masked)}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Jam'iyya Payout Callout for This Month */}
      {payoutRows.length > 0 && (
        <section className="rounded-2xl border border-[#CBE0D8] bg-[#EFF7F4] p-5 dark:border-[#244A3E] dark:bg-[#132620]">
          <div className="flex flex-col gap-3">
            {payoutRows.map((row) => (
              <div
                key={row.obligation.id}
                className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D6B58] text-white dark:bg-[#2EB094] dark:text-[#0B1714]">
                    <Gift className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#111D18] dark:text-[#ECF3F0]">
                      موعد قبض {row.obligation.name} هذا الشهر
                    </h2>
                    <p className="mt-0.5 text-sm text-[#3F534B] tabular-nums dark:text-[#A8BDB5]">
                      المستحق لك: {displayCurrency(row.payoutAmount ?? row.obligation.amount, currency, masked)} · {row.obligation.recipient}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRecordPayout(row)}
                  className="min-h-[44px] shrink-0 rounded-xl bg-[#0D6B58] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#095445] dark:bg-[#2EB094] dark:text-[#0B1714] whitespace-nowrap"
                >
                  تسجيل استلام القبض
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6-Month Income vs Expense Trend Chart */}
      <TrendChart points={trendPoints} currency={currency} masked={masked} />

      {/* Upcoming Obligations & Breakdown / Recent Transactions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[#E3E9E6] bg-white p-5 sm:p-6 lg:col-span-7 dark:border-[#24322D] dark:bg-[#151F1C]">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
                أقرب الالتزامات المستحقة
              </h2>
              <p className="text-xs text-[#64756E] dark:text-[#869A93]">
                يدعم السداد الكامل أو الجزئي واختيار المحفظة
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('summary')}
              className="min-h-[40px] px-2 text-sm font-semibold text-[#0D6B58] hover:underline dark:text-[#2EB094] whitespace-nowrap"
            >
              الملخص والتوقعات
            </button>
          </div>

          {upcomingSlice.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#55645E] dark:text-[#93A69F]">
                لا توجد التزامات مسجلة لهذا الشهر بعد.
              </p>
              <button
                type="button"
                onClick={onAddObligation}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0D6B58] px-5 py-2 text-sm font-semibold text-white dark:bg-[#2EB094] dark:text-[#0B1714]"
              >
                <Plus className="h-4 w-4" />
                إضافة أول التزام
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E9EFEC] dark:divide-[#202E29]">
              {upcomingSlice.map((row) => {
                const isPaid = row.status === 'paid';
                const statusColor =
                  row.status === 'paid'
                    ? 'text-[#0D6B58] dark:text-[#2EB094]'
                    : row.status === 'partial'
                      ? 'text-[#B45309] dark:text-[#FBBF24]'
                      : row.status === 'overdue'
                        ? 'text-[#B91C1C] dark:text-[#F87171]'
                        : row.status === 'today'
                          ? 'text-[#B45309] dark:text-[#FBBF24]'
                          : 'text-[#55645E] dark:text-[#93A69F]';

                return (
                  <div
                    key={row.obligation.id}
                    className="flex flex-col gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <h3 className="text-sm font-bold text-[#111D18] dark:text-[#ECF3F0]">
                          {row.obligation.name}
                        </h3>
                        <span className="text-xs text-[#64756E] dark:text-[#869A93]">
                          {OBLIGATION_TYPE_LABELS[row.obligation.type]}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#55645E] dark:text-[#93A69F]">
                        <span>{row.obligation.recipient}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{formatDateArabic(row.dueDate)}</span>
                        <span aria-hidden="true"> · </span>
                        <span className={`font-semibold ${statusColor}`}>
                          {formatDueCountdown(row.daysUntilDue, row.status)}
                        </span>
                        {row.status === 'partial' && (
                          <span className="tabular-nums">
                            {' '}
                            (مسدد {displayCurrency(row.paidForMonth, currency, masked)})
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span className="text-sm font-bold text-[#111D18] tabular-nums whitespace-nowrap dark:text-[#ECF3F0]">
                        {displayCurrency(
                          isPaid ? row.obligation.amount : row.remainingForMonth,
                          currency,
                          masked,
                        )}
                      </span>
                      {isPaid ? (
                        <button
                          type="button"
                          onClick={() => onUnmarkPaid(row)}
                          aria-label={`إلغاء دفع ${row.obligation.name}`}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E3E9E6] px-3 py-1.5 text-xs font-semibold text-[#55645E] hover:bg-[#F3F6F4] dark:border-[#24322D] dark:text-[#93A69F] whitespace-nowrap"
                        >
                          <Undo2 className="h-3.5 w-3.5" />
                          <span>إلغاء</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onPayObligation(row)}
                          aria-label={`سداد ${row.obligation.name}`}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0D6B58] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#095445] dark:bg-[#2EB094] dark:text-[#0B1714] whitespace-nowrap"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>{row.status === 'partial' ? 'استكمال' : 'سداد'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-[#E3E9E6] bg-white p-5 sm:p-6 dark:border-[#24322D] dark:bg-[#151F1C]">
            <h2 className="mb-4 text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
              توزيع مصروفات الشهر
            </h2>
            {stats.expenseByCategory.length === 0 ? (
              <p className="py-4 text-sm text-[#55645E] dark:text-[#93A69F]">
                لم تُسجَّل مصروفات في {formatMonthLabel(monthKey)} بعد.
              </p>
            ) : (
              <div className="space-y-3.5">
                {stats.expenseByCategory.slice(0, 5).map((item) => (
                  <div key={item.category}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                        {item.category}
                      </span>
                      <span className="text-[#55645E] tabular-nums dark:text-[#93A69F]">
                        {displayCurrency(item.amount, currency, masked)} ·{' '}
                        <span dir="ltr">{item.share}%</span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#EDF2F0] dark:bg-[#1F2D28]">
                      <div
                        className="h-full rounded-full bg-[#0D6B58] transition-all duration-300 dark:bg-[#2EB094]"
                        style={{ width: `${Math.max(4, Math.min(100, item.share))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#E3E9E6] bg-white p-5 sm:p-6 dark:border-[#24322D] dark:bg-[#151F1C]">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
                أحدث المعاملات
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('transactions')}
                className="min-h-[40px] px-2 text-sm font-semibold text-[#0D6B58] hover:underline dark:text-[#2EB094] whitespace-nowrap"
              >
                عرض الكل
              </button>
            </div>
            {recentTransactions.length === 0 ? (
              <p className="py-4 text-sm text-[#55645E] dark:text-[#93A69F]">
                لا توجد معاملات مسجلة حتى الآن.
              </p>
            ) : (
              <div className="divide-y divide-[#E9EFEC] dark:divide-[#202E29]">
                {recentTransactions.slice(0, 4).map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#111D18] dark:text-[#ECF3F0]">
                        {tx.notes || tx.category}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64756E] dark:text-[#869A93]">
                        {tx.category} · <span className="tabular-nums">{formatDateArabic(tx.date)}</span>
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-sm font-bold tabular-nums whitespace-nowrap ${
                        tx.type === 'income'
                          ? 'text-[#0D6B58] dark:text-[#2EB094]'
                          : tx.type === 'transfer'
                            ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                            : 'text-[#B91C1C] dark:text-[#F87171]'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : tx.type === 'transfer' ? '⇄' : '−'}{' '}
                      {displayCurrency(tx.amount, currency, masked)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
