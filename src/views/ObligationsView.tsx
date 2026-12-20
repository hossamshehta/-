import React, { useMemo, useState } from 'react';
import { Check, Gift, Pencil, Plus, Trash2, Undo2 } from 'lucide-react';
import type { CurrencyCode, Obligation, ObligationPayment, ObligationType, Transaction } from '../types/models';
import { OBLIGATION_TYPE_LABELS } from '../types/models';
import type { MonthlyObligationRow } from '../utils/finance';
import {
  displayCurrency,
  formatMonthLabel,
  getPaidMonthsCount,
  getRemainingObligationAmount,
} from '../utils/finance';

type FilterType = 'all' | ObligationType | 'completed';

interface ObligationsViewProps {
  monthKey: string;
  currency: CurrencyCode;
  masked: boolean;
  obligations: Obligation[];
  payments: ObligationPayment[];
  transactions: Transaction[];
  monthlyRows: MonthlyObligationRow[];
  onAdd: () => void;
  onEdit: (ob: Obligation) => void;
  onDelete: (ob: Obligation) => void;
  onPayObligation: (row: MonthlyObligationRow) => void;
  onUnmarkPaid: (row: MonthlyObligationRow) => void;
  onRecordPayout: (row: MonthlyObligationRow) => void;
}

const FILTERS: Array<{ id: FilterType; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'jamiyya', label: 'جمعيات' },
  { id: 'installment', label: 'أقساط' },
  { id: 'bill', label: 'فواتير' },
  { id: 'completed', label: 'مكتملة' },
];

export const ObligationsView: React.FC<ObligationsViewProps> = ({
  monthKey,
  currency,
  masked,
  obligations,
  payments,
  transactions,
  monthlyRows,
  onAdd,
  onEdit,
  onDelete,
  onPayObligation,
  onUnmarkPaid,
  onRecordPayout,
}) => {
  const [filter, setFilter] = useState<FilterType>('all');

  const rowMap = useMemo(() => {
    const map = new Map<string, MonthlyObligationRow>();
    for (const r of monthlyRows) map.set(r.obligation.id, r);
    return map;
  }, [monthlyRows]);

  const filtered = useMemo(() => {
    return obligations.filter((ob) => {
      const paidCount = getPaidMonthsCount(ob, payments);
      const isCompleted = ob.totalMonths !== null && paidCount >= ob.totalMonths;
      if (filter === 'completed') return isCompleted;
      if (filter === 'all') return true;
      return ob.type === filter;
    });
  }, [obligations, payments, filter]);

  const totalMonthlyCommitment = useMemo(() => {
    return obligations
      .filter((ob) => {
        const paidCount = getPaidMonthsCount(ob, payments);
        return ob.totalMonths === null || paidCount < ob.totalMonths;
      })
      .reduce((acc, ob) => acc + ob.amount, 0);
  }, [obligations, payments]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111D18] dark:text-[#ECF3F0]">
            الالتزامات الدورية
          </h1>
          <p className="mt-1 text-sm text-[#55645E] tabular-nums dark:text-[#93A69F]">
            إجمالي الالتزامات الشهرية النشطة: {displayCurrency(totalMonthlyCommitment, currency, masked)}
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0D6B58] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#095445] dark:bg-[#2EB094] dark:text-[#0B1714] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>إضافة التزام</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#EAEFEC] p-1 sm:w-fit dark:bg-[#151F1C]">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
              filter === f.id
                ? 'bg-white text-[#0D6B58] shadow-sm dark:bg-[#1F2E29] dark:text-[#2EB094]'
                : 'text-[#55645E] hover:text-[#111D18] dark:text-[#93A69F] dark:hover:text-[#ECF3F0]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E3E9E6] bg-white px-6 py-14 text-center dark:border-[#24322D] dark:bg-[#151F1C]">
          <p className="text-base font-semibold text-[#111D18] dark:text-[#ECF3F0]">
            لا توجد التزامات مطابقة لهذا التصنيف
          </p>
          <p className="mt-1 text-sm text-[#55645E] dark:text-[#93A69F]">
            أضف جمعية أو قسطاً أو فاتورة شهرية لتتبع مواعيد السداد والقبض تلقائياً.
          </p>
          <button
            type="button"
            onClick={onAdd}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0D6B58] px-5 py-2 text-sm font-semibold text-white dark:bg-[#2EB094] dark:text-[#0B1714]"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة التزام جديد</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((ob) => {
            const paidCount = getPaidMonthsCount(ob, payments);
            const isCompleted = ob.totalMonths !== null && paidCount >= ob.totalMonths;
            const remainingAmount = getRemainingObligationAmount(ob, payments);
            const progressPct =
              ob.totalMonths !== null
                ? Math.min(100, Math.round((paidCount / ob.totalMonths) * 100))
                : 0;
            const currentRow = rowMap.get(ob.id);
            const payoutAlreadyClaimed =
              ob.type === 'jamiyya' && ob.payoutMonth
                ? transactions.some(
                    (tx) =>
                      tx.obligationId === ob.id &&
                      tx.isPayout &&
                      tx.obligationMonth === ob.payoutMonth,
                  )
                : false;

            return (
              <article
                key={ob.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E3E9E6] bg-white p-5 dark:border-[#24322D] dark:bg-[#151F1C]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#64756E] dark:text-[#869A93]">
                        {OBLIGATION_TYPE_LABELS[ob.type]} · يستحق يوم {ob.dueDay} من كل شهر
                      </p>
                      <h2 className="mt-1 text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
                        {ob.name}
                      </h2>
                      <p className="mt-0.5 text-sm text-[#55645E] dark:text-[#93A69F]">
                        المستلم: {ob.recipient}
                      </p>
                    </div>
                    <p className="shrink-0 text-lg font-bold text-[#111D18] tabular-nums whitespace-nowrap dark:text-[#ECF3F0]">
                      {displayCurrency(ob.amount, currency, masked)}
                    </p>
                  </div>

                  {ob.totalMonths !== null && (
                    <div className="mt-4">
                      <div className="mb-1.5 flex items-center justify-between text-xs text-[#55645E] tabular-nums dark:text-[#93A69F]">
                        <span>
                          المدفوع: {paidCount} من {ob.totalMonths} شهر
                        </span>
                        <span>
                          {isCompleted
                            ? 'مكتمل بالكامل'
                            : `المتبقي: ${displayCurrency(remainingAmount ?? 0, currency, masked)}`}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EDF2F0] dark:bg-[#1F2D28]">
                        <div
                          className="h-full rounded-full bg-[#0D6B58] transition-all duration-300 dark:bg-[#2EB094]"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {currentRow && currentRow.status === 'partial' && (
                    <p className="mt-3 text-xs font-semibold text-[#B45309] tabular-nums dark:text-[#FBBF24]">
                      سداد جزئي لشهر {formatMonthLabel(monthKey)}: {displayCurrency(currentRow.paidForMonth, currency, masked)} (المتبقي {displayCurrency(currentRow.remainingForMonth, currency, masked)})
                    </p>
                  )}

                  {ob.type === 'jamiyya' && ob.payoutMonth && (
                    <p className="mt-3 text-xs font-semibold text-[#0D6B58] dark:text-[#2EB094]">
                      شهر القبض: {formatMonthLabel(ob.payoutMonth)}
                      {ob.payoutAmount
                        ? ` · ${displayCurrency(ob.payoutAmount, currency, masked)}`
                        : ob.totalMonths
                          ? ` · ${displayCurrency(ob.totalMonths * ob.amount, currency, masked)}`
                          : ''}
                      {payoutAlreadyClaimed ? ' (تم الاستلام)' : ''}
                    </p>
                  )}

                  {ob.notes && (
                    <p className="mt-2.5 text-xs leading-relaxed text-[#64756E] dark:text-[#869A93]">
                      {ob.notes}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF2F0] pt-4 dark:border-[#202E29]">
                  <div className="flex flex-wrap items-center gap-2">
                    {currentRow && currentRow.paidForMonth > 0 && (
                      <button
                        type="button"
                        onClick={() => onUnmarkPaid(currentRow)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E3E9E6] px-3 py-1.5 text-xs font-semibold text-[#55645E] hover:bg-[#F3F6F4] dark:border-[#24322D] dark:text-[#93A69F] whitespace-nowrap"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                        <span>إلغاء دفع {formatMonthLabel(monthKey)}</span>
                      </button>
                    )}

                    {currentRow && currentRow.status !== 'paid' && !isCompleted && (
                      <button
                        type="button"
                        onClick={() => onPayObligation(currentRow)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0D6B58] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#095445] dark:bg-[#2EB094] dark:text-[#0B1714] whitespace-nowrap"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>
                          {currentRow.status === 'partial'
                            ? `استكمال ${formatMonthLabel(monthKey)}`
                            : `دفع ${formatMonthLabel(monthKey)}`}
                        </span>
                      </button>
                    )}

                    {currentRow && currentRow.isPayoutMonth && !currentRow.payoutReceived && (
                      <button
                        type="button"
                        onClick={() => onRecordPayout(currentRow)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#0D6B58] px-3.5 py-1.5 text-xs font-semibold text-[#0D6B58] hover:bg-[#E9F3F0] dark:border-[#2EB094] dark:text-[#2EB094] whitespace-nowrap"
                      >
                        <Gift className="h-3.5 w-3.5" />
                        <span>تسجيل القبض</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(ob)}
                      aria-label={`تعديل ${ob.name}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-[#55645E] hover:bg-[#F0F4F2] dark:text-[#93A69F]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(ob)}
                      aria-label={`حذف ${ob.name}`}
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
