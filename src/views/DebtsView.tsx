import React, { useMemo, useState } from 'react';
import { HandCoins, Pencil, Plus, Trash2 } from 'lucide-react';
import type { CurrencyCode, DebtDirection, DebtRecord } from '../types/models';
import { DEBT_DIRECTION_LABELS } from '../types/models';
import type { DebtSummaryRow } from '../utils/finance';
import { displayCurrency, formatDateArabic } from '../utils/finance';

interface DebtsViewProps {
  currency: CurrencyCode;
  masked: boolean;
  rows: DebtSummaryRow[];
  onAdd: () => void;
  onEdit: (debt: DebtRecord) => void;
  onDelete: (debt: DebtRecord) => void;
  onSettle: (row: DebtSummaryRow) => void;
}

type DebtFilter = 'all' | DebtDirection | 'settled';

export const DebtsView: React.FC<DebtsViewProps> = ({
  currency,
  masked,
  rows,
  onAdd,
  onEdit,
  onDelete,
  onSettle,
}) => {
  const [filter, setFilter] = useState<DebtFilter>('all');

  const totals = useMemo(() => {
    let lentRemaining = 0;
    let borrowedRemaining = 0;
    for (const r of rows) {
      if (r.isSettled) continue;
      if (r.debt.direction === 'lent') lentRemaining += r.remainingAmount;
      else borrowedRemaining += r.remainingAmount;
    }
    return {
      lentRemaining,
      borrowedRemaining,
      net: lentRemaining - borrowedRemaining,
    };
  }, [rows]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (filter === 'settled') return r.isSettled;
      if (filter === 'all') return true;
      return r.debt.direction === filter && !r.isSettled;
    });
  }, [rows, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111D18] dark:text-[#ECF3F0]">
            الديون والسلف الشخصية
          </h1>
          <p className="mt-1 text-sm text-[#55645E] dark:text-[#93A69F]">
            تتبع المبالغ التي أقرضتها للغير أو استلفتها منهم مع سداد كامل أو جزئي
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0D6B58] px-5 py-2 text-sm font-semibold text-white hover:bg-[#095445] dark:bg-[#2EB094] dark:text-[#0B1714] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>إضافة دين أو سلفة</span>
        </button>
      </div>

      {/* Totals strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E3E9E6] bg-white p-4 dark:border-[#24322D] dark:bg-[#151F1C]">
          <p className="text-xs font-medium text-[#64756E] dark:text-[#869A93]">لي عند الغير (متبقي للتحصيل)</p>
          <p className="mt-1.5 text-xl font-bold text-[#0D6B58] tabular-nums dark:text-[#2EB094]">
            {displayCurrency(totals.lentRemaining, currency, masked)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E3E9E6] bg-white p-4 dark:border-[#24322D] dark:bg-[#151F1C]">
          <p className="text-xs font-medium text-[#64756E] dark:text-[#869A93]">عليّ للغير (متبقي للسداد)</p>
          <p className="mt-1.5 text-xl font-bold text-[#B91C1C] tabular-nums dark:text-[#F87171]">
            {displayCurrency(totals.borrowedRemaining, currency, masked)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E3E9E6] bg-white p-4 dark:border-[#24322D] dark:bg-[#151F1C]">
          <p className="text-xs font-medium text-[#64756E] dark:text-[#869A93]">الصافي</p>
          <p className="mt-1.5 text-xl font-bold text-[#111D18] tabular-nums dark:text-[#ECF3F0]">
            {displayCurrency(totals.net, currency, masked)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#EAEFEC] p-1 sm:w-fit dark:bg-[#151F1C]">
        {(
          [
            { id: 'all', label: 'الكل' },
            { id: 'lent', label: 'لي عند الغير' },
            { id: 'borrowed', label: 'عليّ للغير' },
            { id: 'settled', label: 'مقفلة بالكامل' },
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              filter === f.id
                ? 'bg-white text-[#0D6B58] shadow-sm dark:bg-[#1F2E29] dark:text-[#2EB094]'
                : 'text-[#55645E] dark:text-[#93A69F]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Debts List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E3E9E6] bg-white px-6 py-14 text-center dark:border-[#24322D] dark:bg-[#151F1C]">
          <p className="text-base font-semibold text-[#111D18] dark:text-[#ECF3F0]">
            لا توجد ديون أو سلف مطابقة
          </p>
          <p className="mt-1 text-sm text-[#55645E] dark:text-[#93A69F]">
            أضف أي سلفة أو دين لمتابعة السداد الجزئي والكامل وتحديث رصيد المحفظة تلقائياً.
          </p>
          <button
            type="button"
            onClick={onAdd}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0D6B58] px-5 text-sm font-semibold text-white dark:bg-[#2EB094] dark:text-[#0B1714]"
          >
            <Plus className="h-4 w-4" />
            <span>تسجيل أول دين أو سلفة</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((row) => {
            const isLent = row.debt.direction === 'lent';
            return (
              <article
                key={row.debt.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E3E9E6] bg-white p-5 dark:border-[#24322D] dark:bg-[#151F1C]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-semibold ${
                          isLent
                            ? 'text-[#0D6B58] dark:text-[#2EB094]'
                            : 'text-[#B91C1C] dark:text-[#F87171]'
                        }`}
                      >
                        {DEBT_DIRECTION_LABELS[row.debt.direction]}
                        {row.debt.dueDate && (
                          <span className="text-[#64756E] font-normal dark:text-[#869A93]">
                            {' · '}موعد السداد: {formatDateArabic(row.debt.dueDate)}
                          </span>
                        )}
                      </p>
                      <h2 className="mt-1 text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
                        {row.debt.personName}
                      </h2>
                    </div>
                    <div className="text-left shrink-0">
                      <p className="text-lg font-bold text-[#111D18] tabular-nums dark:text-[#ECF3F0]">
                        {displayCurrency(row.remainingAmount, currency, masked)}
                      </p>
                      <p className="text-[11px] text-[#64756E] tabular-nums dark:text-[#869A93]">
                        من {displayCurrency(row.debt.totalAmount, currency, masked)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs text-[#55645E] tabular-nums dark:text-[#93A69F]">
                      <span>المسدَّد: {displayCurrency(row.paidAmount, currency, masked)}</span>
                      <span dir="ltr">{row.progressPct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#EDF2F0] dark:bg-[#1F2D28]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isLent ? 'bg-[#0D6B58] dark:bg-[#2EB094]' : 'bg-[#C94A4A] dark:bg-[#F87171]'
                        }`}
                        style={{ width: `${row.progressPct}%` }}
                      />
                    </div>
                  </div>

                  {row.debt.notes && (
                    <p className="mt-2.5 text-xs text-[#64756E] dark:text-[#869A93]">
                      {row.debt.notes}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#EDF2F0] pt-4 dark:border-[#202E29]">
                  {row.isSettled ? (
                    <span className="text-xs font-semibold text-[#0D6B58] dark:text-[#2EB094]">
                      مقفل بالكامل
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSettle(row)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0D6B58] px-3.5 text-xs font-semibold text-white hover:bg-[#095445] dark:bg-[#2EB094] dark:text-[#0B1714] whitespace-nowrap"
                    >
                      <HandCoins className="h-3.5 w-3.5" />
                      <span>{isLent ? 'تحصيل دفعة' : 'سداد دفعة'}</span>
                    </button>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(row.debt)}
                      aria-label={`تعديل ${row.debt.personName}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-[#55645E] hover:bg-[#F0F4F2] dark:text-[#93A69F]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(row.debt)}
                      aria-label={`حذف ${row.debt.personName}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-[#55645E] hover:bg-[#FEE2E2] hover:text-[#B91C1C] dark:text-[#93A69F]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
