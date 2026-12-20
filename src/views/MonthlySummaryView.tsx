import React, { useMemo, useState } from 'react';
import { Check, Download, Gift, Printer, Undo2 } from 'lucide-react';
import type { CurrencyCode } from '../types/models';
import { OBLIGATION_TYPE_LABELS } from '../types/models';
import type {
  ForecastMonthPoint,
  MonthlyObligationRow,
  MonthlyStats,
} from '../utils/finance';
import {
  buildMonthlySummaryCSV,
  displayCurrency,
  formatDateArabic,
  formatDueCountdown,
  formatMonthLabel,
  shiftMonthKey,
} from '../utils/finance';
import { MonthSwitcher } from '../components/MonthSwitcher';

type SummaryTab = 'current' | 'forecast';
type SummaryFilter = 'all' | 'early' | 'late' | 'unpaid' | 'paid';

interface MonthlySummaryViewProps {
  monthKey: string;
  onChangeMonth: (next: string) => void;
  currency: CurrencyCode;
  masked: boolean;
  stats: MonthlyStats;
  rows: MonthlyObligationRow[];
  forecastPoints: ForecastMonthPoint[];
  onPayObligation: (row: MonthlyObligationRow) => void;
  onUnmarkPaid: (row: MonthlyObligationRow) => void;
  onRecordPayout: (row: MonthlyObligationRow) => void;
}

const FILTERS: Array<{ id: SummaryFilter; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'early', label: 'أول الشهر (1–15)' },
  { id: 'late', label: 'آخر الشهر (16–31)' },
  { id: 'unpaid', label: 'غير مكتمل' },
  { id: 'paid', label: 'مدفوع' },
];

export const MonthlySummaryView: React.FC<MonthlySummaryViewProps> = ({
  monthKey,
  onChangeMonth,
  currency,
  masked,
  stats,
  rows,
  forecastPoints,
  onPayObligation,
  onUnmarkPaid,
  onRecordPayout,
}) => {
  const [viewMode, setViewMode] = useState<SummaryTab>('current');
  const [filter, setFilter] = useState<SummaryFilter>('all');

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (filter === 'early') return r.halfOfMonth === 'early';
      if (filter === 'late') return r.halfOfMonth === 'late';
      if (filter === 'unpaid') return r.status !== 'paid' && !r.isCompleted;
      if (filter === 'paid') return r.status === 'paid';
      return true;
    });
  }, [rows, filter]);

  const forecastTotals = useMemo(() => {
    let totalDue = 0;
    let totalPayouts = 0;
    for (const p of forecastPoints) {
      totalDue += p.dueRemaining;
      totalPayouts += p.expectedPayouts;
    }
    const finalBalance = forecastPoints[forecastPoints.length - 1]?.projectedEndBalance ?? 0;
    const maxBar = Math.max(
      1,
      ...forecastPoints.map((p) => Math.max(p.dueRemaining, p.expectedPayouts)),
    );
    return { totalDue, totalPayouts, finalBalance, maxBar };
  }, [forecastPoints]);

  const handleExportCSV = () => {
    const csv = buildMonthlySummaryCSV(filteredRows, currency);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daftar-summary-${monthKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getStatusTextColor = (status: MonthlyObligationRow['status']) => {
    if (status === 'paid') return 'text-[#0D6B58] dark:text-[#2EB094]';
    if (status === 'partial') return 'text-[#B45309] dark:text-[#FBBF24]';
    if (status === 'overdue') return 'text-[#B91C1C] dark:text-[#F87171]';
    if (status === 'today') return 'text-[#B45309] dark:text-[#FBBF24]';
    return 'text-[#4B5C55] dark:text-[#A4B5AF]';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111D18] dark:text-[#ECF3F0]">
            {viewMode === 'current'
              ? `ملخص التزامات ${formatMonthLabel(monthKey)}`
              : 'توقعات التدفقات لـ 6 شهور قادمة'}
          </h1>
          <p className="mt-1 text-sm text-[#55645E] dark:text-[#93A69F]">
            {viewMode === 'current'
              ? 'جدول كامل بكل جهة أو شخص عليك الدفع له هذا الشهر مع مواعيد الاستحقاق'
              : 'تخطيط استباقي للالتزامات الدورية ومواعيد قبض الجمعيات القادمة'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <MonthSwitcher
            monthKey={monthKey}
            onChange={onChangeMonth}
            shiftMonth={shiftMonthKey}
          />
          {viewMode === 'current' && (
            <>
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E3E9E6] bg-white px-3.5 py-2 text-sm font-semibold text-[#111D18] hover:bg-[#F0F4F2] dark:border-[#24322D] dark:bg-[#151F1C] dark:text-[#ECF3F0] dark:hover:bg-[#1D2B26] whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                aria-label="طباعة الملخص الشهري"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E3E9E6] bg-white px-3.5 py-2 text-sm font-semibold text-[#111D18] hover:bg-[#F0F4F2] dark:border-[#24322D] dark:bg-[#151F1C] dark:text-[#ECF3F0] dark:hover:bg-[#1D2B26] whitespace-nowrap shrink-0"
              >
                <Printer className="h-4 w-4" />
                <span>طباعة</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="inline-flex w-full rounded-xl bg-[#EAEFEC] p-1 sm:w-fit dark:bg-[#151F1C] no-print">
        <button
          type="button"
          onClick={() => setViewMode('current')}
          className={`flex-1 min-h-[40px] rounded-lg px-4 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 sm:flex-none ${
            viewMode === 'current'
              ? 'bg-white text-[#0D6B58] shadow-sm dark:bg-[#1F2E29] dark:text-[#2EB094]'
              : 'text-[#55645E] hover:text-[#111D18] dark:text-[#93A69F]'
          }`}
        >
          ملخص الشهر الحالي
        </button>
        <button
          type="button"
          onClick={() => setViewMode('forecast')}
          className={`flex-1 min-h-[40px] rounded-lg px-4 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 sm:flex-none ${
            viewMode === 'forecast'
              ? 'bg-white text-[#0D6B58] shadow-sm dark:bg-[#1F2E29] dark:text-[#2EB094]'
              : 'text-[#55645E] hover:text-[#111D18] dark:text-[#93A69F]'
          }`}
        >
          توقعات 6 شهور قادمة
        </button>
      </div>

      {viewMode === 'current' ? (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E3E9E6] bg-white p-4 dark:border-[#24322D] dark:bg-[#151F1C]">
              <p className="text-xs font-medium text-[#64756E] dark:text-[#869A93]">إجمالي المطلوب</p>
              <p className="mt-1.5 text-lg font-bold text-[#111D18] tabular-nums dark:text-[#ECF3F0]">
                {displayCurrency(stats.dueTotal, currency, masked)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E3E9E6] bg-white p-4 dark:border-[#24322D] dark:bg-[#151F1C]">
              <p className="text-xs font-medium text-[#64756E] dark:text-[#869A93]">تم سداده</p>
              <p className="mt-1.5 text-lg font-bold text-[#0D6B58] tabular-nums dark:text-[#2EB094]">
                {displayCurrency(stats.duePaid, currency, masked)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E3E9E6] bg-white p-4 dark:border-[#24322D] dark:bg-[#151F1C]">
              <p className="text-xs font-medium text-[#64756E] dark:text-[#869A93]">المتبقي للسداد</p>
              <p className="mt-1.5 text-lg font-bold text-[#B91C1C] tabular-nums dark:text-[#F87171]">
                {displayCurrency(stats.dueRemaining, currency, masked)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E3E9E6] bg-white p-4 dark:border-[#24322D] dark:bg-[#151F1C]">
              <p className="text-xs font-medium text-[#64756E] dark:text-[#869A93]">قبض جمعيات متوقع</p>
              <p className="mt-1.5 text-lg font-bold text-[#0D6B58] tabular-nums dark:text-[#2EB094]">
                {displayCurrency(stats.expectedPayouts, currency, masked)}
              </p>
            </div>
          </div>

          {/* Period Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#EAEFEC] p-1 sm:w-fit dark:bg-[#151F1C] no-print">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  filter === f.id
                    ? 'bg-white text-[#0D6B58] shadow-sm dark:bg-[#1F2E29] dark:text-[#2EB094]'
                    : 'text-[#55645E] hover:text-[#111D18] dark:text-[#93A69F] dark:hover:text-[#ECF3F0]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Table / Responsive Cards */}
          <section className="overflow-hidden rounded-2xl border border-[#E3E9E6] bg-white dark:border-[#24322D] dark:bg-[#151F1C]">
            {filteredRows.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-[#55645E] dark:text-[#93A69F]">
                لا توجد التزامات ضمن هذه التصفية لشهر {formatMonthLabel(monthKey)}.
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-right text-sm">
                    <thead className="border-b border-[#E3E9E6] bg-[#F7FAF8] text-xs font-semibold text-[#55645E] dark:border-[#24322D] dark:bg-[#121A17] dark:text-[#93A69F]">
                      <tr>
                        <th className="px-5 py-3.5">الالتزام</th>
                        <th className="px-4 py-3.5">الجهة المستلمة</th>
                        <th className="px-4 py-3.5">النوع</th>
                        <th className="px-4 py-3.5">تاريخ الاستحقاق</th>
                        <th className="px-4 py-3.5">القسط</th>
                        <th className="px-4 py-3.5 text-left">المبلغ</th>
                        <th className="px-4 py-3.5">الحالة</th>
                        <th className="px-5 py-3.5 text-left no-print">إجراء</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF2F0] dark:divide-[#202E29]">
                      {filteredRows.map((row) => (
                        <tr
                          key={row.obligation.id}
                          className="transition-colors hover:bg-[#F9FBFA] dark:hover:bg-[#182420]"
                        >
                          <td className="px-5 py-4">
                            <div className="font-bold text-[#111D18] dark:text-[#ECF3F0]">
                              {row.obligation.name}
                            </div>
                            {row.status === 'partial' && (
                              <div className="mt-0.5 text-xs font-medium text-[#B45309] tabular-nums dark:text-[#FBBF24]">
                                مسدد: {displayCurrency(row.paidForMonth, currency, masked)} · متبقي:{' '}
                                {displayCurrency(row.remainingForMonth, currency, masked)}
                              </div>
                            )}
                            {row.isPayoutMonth && (
                              <div className="mt-0.5 text-xs font-semibold text-[#0D6B58] dark:text-[#2EB094]">
                                موعد قبض:{' '}
                                {displayCurrency(
                                  row.payoutAmount ?? row.obligation.amount,
                                  currency,
                                  masked,
                                )}
                                {row.payoutReceived ? ' (تم الاستلام)' : ''}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-4 text-[#4B5C55] dark:text-[#A4B5AF]">
                            {row.obligation.recipient}
                          </td>
                          <td className="px-4 py-4 text-[#55645E] dark:text-[#93A69F]">
                            {OBLIGATION_TYPE_LABELS[row.obligation.type]}
                          </td>
                          <td className="px-4 py-4 text-[#4B5C55] tabular-nums whitespace-nowrap dark:text-[#A4B5AF]">
                            {formatDateArabic(row.dueDate)}
                          </td>
                          <td className="px-4 py-4 text-[#55645E] tabular-nums whitespace-nowrap dark:text-[#93A69F]">
                            {row.totalMonths === null ? (
                              'مستمر'
                            ) : (
                              <span dir="ltr">
                                {row.installmentNumber} / {row.totalMonths}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-4 text-left font-bold text-[#111D18] tabular-nums whitespace-nowrap dark:text-[#ECF3F0]">
                            {displayCurrency(row.obligation.amount, currency, masked)}
                          </td>
                          <td
                            className={`px-4 py-4 text-xs font-semibold whitespace-nowrap ${getStatusTextColor(row.status)}`}
                          >
                            {formatDueCountdown(row.daysUntilDue, row.status)}
                          </td>
                          <td className="px-5 py-4 text-left no-print">
                            <div className="inline-flex items-center gap-2">
                              {row.paidForMonth > 0 && (
                                <button
                                  type="button"
                                  onClick={() => onUnmarkPaid(row)}
                                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#E3E9E6] px-3 py-1 text-xs font-semibold text-[#55645E] hover:bg-[#F3F6F4] dark:border-[#24322D] dark:text-[#93A69F] whitespace-nowrap shrink-0"
                                >
                                  <Undo2 className="h-3.5 w-3.5" />
                                  <span>إلغاء الدفع</span>
                                </button>
                              )}
                              {row.status !== 'paid' && !row.isCompleted && (
                                <button
                                  type="button"
                                  onClick={() => onPayObligation(row)}
                                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[#0D6B58] px-3 py-1 text-xs font-semibold text-white hover:bg-[#095445] dark:bg-[#2EB094] dark:text-[#0B1714] whitespace-nowrap shrink-0"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  <span>{row.status === 'partial' ? 'استكمال' : 'تم الدفع'}</span>
                                </button>
                              )}
                              {row.isPayoutMonth && !row.payoutReceived && (
                                <button
                                  type="button"
                                  onClick={() => onRecordPayout(row)}
                                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#0D6B58] px-2.5 py-1 text-xs font-semibold text-[#0D6B58] hover:bg-[#E9F3F0] dark:border-[#2EB094] dark:text-[#2EB094] whitespace-nowrap shrink-0"
                                >
                                  <Gift className="h-3.5 w-3.5" />
                                  <span>قبض</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Stacked Rows */}
                <div className="divide-y divide-[#EDF2F0] md:hidden dark:divide-[#202E29]">
                  {filteredRows.map((row) => (
                    <div key={row.obligation.id} className="space-y-2.5 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-bold text-[#111D18] dark:text-[#ECF3F0]">
                            {row.obligation.name}
                          </p>
                          <p className="mt-0.5 text-xs text-[#55645E] dark:text-[#93A69F]">
                            {row.obligation.recipient} · {OBLIGATION_TYPE_LABELS[row.obligation.type]}
                          </p>
                        </div>
                        <p className="shrink-0 font-bold text-[#111D18] tabular-nums dark:text-[#ECF3F0]">
                          {displayCurrency(row.obligation.amount, currency, masked)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-[#55645E] tabular-nums dark:text-[#93A69F]">
                          {formatDateArabic(row.dueDate)}
                          {row.totalMonths !== null && (
                            <>
                              {' · '}
                              القسط{' '}
                              <span dir="ltr">
                                {row.installmentNumber}/{row.totalMonths}
                              </span>
                            </>
                          )}
                        </span>
                        <span className={`font-semibold ${getStatusTextColor(row.status)}`}>
                          {formatDueCountdown(row.daysUntilDue, row.status)}
                        </span>
                      </div>

                      {row.status === 'partial' && (
                        <p className="text-xs font-medium text-[#B45309] tabular-nums dark:text-[#FBBF24]">
                          المسدد: {displayCurrency(row.paidForMonth, currency, masked)} · المتبقي:{' '}
                          {displayCurrency(row.remainingForMonth, currency, masked)}
                        </p>
                      )}

                      {row.isPayoutMonth && (
                        <p className="text-xs font-semibold text-[#0D6B58] dark:text-[#2EB094]">
                          موعد قبض الجمعية:{' '}
                          {displayCurrency(
                            row.payoutAmount ?? row.obligation.amount,
                            currency,
                            masked,
                          )}
                          {row.payoutReceived ? ' (تم الاستلام)' : ''}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1 no-print">
                        {row.paidForMonth > 0 && (
                          <button
                            type="button"
                            onClick={() => onUnmarkPaid(row)}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E3E9E6] px-3 py-1.5 text-xs font-semibold text-[#55645E] dark:border-[#24322D] dark:text-[#93A69F]"
                          >
                            <Undo2 className="h-3.5 w-3.5" />
                            <span>إلغاء الدفع</span>
                          </button>
                        )}
                        {row.status !== 'paid' && !row.isCompleted && (
                          <button
                            type="button"
                            onClick={() => onPayObligation(row)}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0D6B58] px-4 py-1.5 text-xs font-semibold text-white dark:bg-[#2EB094] dark:text-[#0B1714]"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>{row.status === 'partial' ? 'استكمال' : 'تم الدفع'}</span>
                          </button>
                        )}
                        {row.isPayoutMonth && !row.payoutReceived && (
                          <button
                            type="button"
                            onClick={() => onRecordPayout(row)}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#0D6B58] px-3.5 py-1.5 text-xs font-semibold text-[#0D6B58] dark:border-[#2EB094] dark:text-[#2EB094]"
                          >
                            <Gift className="h-3.5 w-3.5" />
                            <span>تسجيل القبض</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </>
      ) : (
        <div className="space-y-6">
          {/* Forecast Summary Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E3E9E6] bg-white p-4 dark:border-[#24322D] dark:bg-[#151F1C]">
              <p className="text-xs font-medium text-[#64756E] dark:text-[#869A93]">
                إجمالي الالتزامات المتبقية (6 شهور)
              </p>
              <p className="mt-1.5 text-xl font-bold text-[#B91C1C] tabular-nums dark:text-[#F87171]">
                {displayCurrency(forecastTotals.totalDue, currency, masked)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E3E9E6] bg-white p-4 dark:border-[#24322D] dark:bg-[#151F1C]">
              <p className="text-xs font-medium text-[#64756E] dark:text-[#869A93]">
                إجمالي قبض الجمعيات المتوقع
              </p>
              <p className="mt-1.5 text-xl font-bold text-[#0D6B58] tabular-nums dark:text-[#2EB094]">
                {displayCurrency(forecastTotals.totalPayouts, currency, masked)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E3E9E6] bg-white p-4 dark:border-[#24322D] dark:bg-[#151F1C]">
              <p className="text-xs font-medium text-[#64756E] dark:text-[#869A93]">
                الرصيد التقديري بعد 6 شهور (دون دخل جديد)
              </p>
              <p
                className={`mt-1.5 text-xl font-bold tabular-nums ${
                  forecastTotals.finalBalance < 0
                    ? 'text-[#B91C1C] dark:text-[#F87171]'
                    : 'text-[#111D18] dark:text-[#ECF3F0]'
                }`}
              >
                {displayCurrency(forecastTotals.finalBalance, currency, masked)}
              </p>
            </div>
          </div>

          {/* Forecast Visual Bar Chart */}
          <section className="rounded-2xl border border-[#E3E9E6] bg-white p-5 sm:p-6 dark:border-[#24322D] dark:bg-[#151F1C]">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
                  مقارنة الالتزامات ومواعيد القبض القادمة
                </h2>
                <p className="text-xs text-[#64756E] dark:text-[#869A93]">
                  توزيع شهري يوضح أشهر الضغط وأشهر قبض الجمعيات
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-semibold text-[#55645E] dark:text-[#93A69F]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#C94A4A] dark:bg-[#F87171]" />
                  التزامات مستحقة
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#0D6B58] dark:bg-[#2EB094]" />
                  قبض جمعيات
                </span>
              </div>
            </div>

            <div className="grid grid-cols-6 items-end gap-2 pt-4 sm:gap-4">
              {forecastPoints.map((pt) => {
                const duePct = Math.round((pt.dueRemaining / forecastTotals.maxBar) * 100);
                const payoutPct = Math.round((pt.expectedPayouts / forecastTotals.maxBar) * 100);
                return (
                  <div key={pt.monthKey} className="flex flex-col items-center gap-2">
                    <div className="flex h-36 w-full items-end justify-center gap-1 sm:gap-1.5">
                      <div
                        className="w-3 rounded-t-md bg-[#C94A4A] transition-all duration-300 sm:w-5 dark:bg-[#F87171]"
                        style={{ height: `${pt.dueRemaining > 0 ? Math.max(6, duePct) : 2}%` }}
                        title={`التزامات: ${displayCurrency(pt.dueRemaining, currency, masked)}`}
                      />
                      <div
                        className="w-3 rounded-t-md bg-[#0D6B58] transition-all duration-300 sm:w-5 dark:bg-[#2EB094]"
                        style={{ height: `${pt.expectedPayouts > 0 ? Math.max(6, payoutPct) : 2}%` }}
                        title={`قبض جمعيات: ${displayCurrency(pt.expectedPayouts, currency, masked)}`}
                      />
                    </div>
                    <span className="text-center text-[11px] font-semibold text-[#4B5C55] dark:text-[#A4B5AF]">
                      {pt.label.split(' ')[0]}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Forecast Table / Mobile Cards */}
          <section className="overflow-hidden rounded-2xl border border-[#E3E9E6] bg-white dark:border-[#24322D] dark:bg-[#151F1C]">
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-right text-sm">
                <thead className="border-b border-[#E3E9E6] bg-[#F7FAF8] text-xs font-semibold text-[#55645E] dark:border-[#24322D] dark:bg-[#121A17] dark:text-[#93A69F]">
                  <tr>
                    <th className="px-5 py-3.5">الشهر</th>
                    <th className="px-4 py-3.5">عدد الالتزامات</th>
                    <th className="px-4 py-3.5 text-left">إجمالي المستحق</th>
                    <th className="px-4 py-3.5 text-left">قبض جمعيات متوقع</th>
                    <th className="px-4 py-3.5 text-left">صافي الشهر</th>
                    <th className="px-5 py-3.5 text-left">الرصيد التقديري</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2F0] dark:divide-[#202E29]">
                  {forecastPoints.map((pt) => (
                    <tr
                      key={pt.monthKey}
                      className="transition-colors hover:bg-[#F9FBFA] dark:hover:bg-[#182420]"
                    >
                      <td className="px-5 py-4 font-bold text-[#111D18] dark:text-[#ECF3F0]">
                        {pt.label}
                      </td>
                      <td className="px-4 py-4 text-[#55645E] tabular-nums dark:text-[#93A69F]">
                        {pt.obligationCount}
                      </td>
                      <td className="px-4 py-4 text-left font-semibold text-[#B91C1C] tabular-nums whitespace-nowrap dark:text-[#F87171]">
                        {displayCurrency(pt.dueRemaining, currency, masked)}
                      </td>
                      <td className="px-4 py-4 text-left">
                        <div className="font-semibold text-[#0D6B58] tabular-nums whitespace-nowrap dark:text-[#2EB094]">
                          {displayCurrency(pt.expectedPayouts, currency, masked)}
                        </div>
                        {pt.payoutNames.length > 0 && (
                          <div className="mt-0.5 text-[11px] text-[#55645E] dark:text-[#93A69F]">
                            {pt.payoutNames.join('، ')}
                          </div>
                        )}
                      </td>
                      <td
                        className={`px-4 py-4 text-left font-semibold tabular-nums whitespace-nowrap ${
                          pt.projectedNet >= 0
                            ? 'text-[#0D6B58] dark:text-[#2EB094]'
                            : 'text-[#B91C1C] dark:text-[#F87171]'
                        }`}
                      >
                        {pt.projectedNet >= 0 ? '+' : '−'}{' '}
                        {displayCurrency(Math.abs(pt.projectedNet), currency, masked)}
                      </td>
                      <td
                        className={`px-5 py-4 text-left font-bold tabular-nums whitespace-nowrap ${
                          pt.projectedEndBalance < 0
                            ? 'text-[#B91C1C] dark:text-[#F87171]'
                            : 'text-[#111D18] dark:text-[#ECF3F0]'
                        }`}
                      >
                        {displayCurrency(pt.projectedEndBalance, currency, masked)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-[#EDF2F0] md:hidden dark:divide-[#202E29]">
              {forecastPoints.map((pt) => (
                <div key={pt.monthKey} className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-[#111D18] dark:text-[#ECF3F0]">{pt.label}</p>
                    <p className="text-xs text-[#55645E] tabular-nums dark:text-[#93A69F]">
                      {pt.obligationCount} التزام
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                    <div>
                      <span className="text-[#64756E] dark:text-[#869A93]">المستحق: </span>
                      <strong className="text-[#B91C1C] dark:text-[#F87171]">
                        {displayCurrency(pt.dueRemaining, currency, masked)}
                      </strong>
                    </div>
                    <div className="text-left">
                      <span className="text-[#64756E] dark:text-[#869A93]">قبض: </span>
                      <strong className="text-[#0D6B58] dark:text-[#2EB094]">
                        {displayCurrency(pt.expectedPayouts, currency, masked)}
                      </strong>
                    </div>
                  </div>
                  {pt.payoutNames.length > 0 && (
                    <p className="text-[11px] font-medium text-[#0D6B58] dark:text-[#2EB094]">
                      موعد قبض: {pt.payoutNames.join('، ')}
                    </p>
                  )}
                  <div className="flex items-center justify-between border-t border-[#F0F4F2] pt-2 text-xs tabular-nums dark:border-[#202E29]">
                    <span className="text-[#64756E] dark:text-[#869A93]">الرصيد التقديري</span>
                    <strong
                      className={
                        pt.projectedEndBalance < 0
                          ? 'text-[#B91C1C] dark:text-[#F87171]'
                          : 'text-[#111D18] dark:text-[#ECF3F0]'
                      }
                    >
                      {displayCurrency(pt.projectedEndBalance, currency, masked)}
                    </strong>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
