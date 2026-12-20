import React from 'react';
import { Bell, Check, Gift, HandCoins, X } from 'lucide-react';
import type { CurrencyCode } from '../types/models';
import type { DebtSummaryRow, MonthlyObligationRow, ReminderItem } from '../utils/finance';
import { displayCurrency, formatDateArabic, formatDueCountdown } from '../utils/finance';

interface ReminderCenterModalProps {
  open: boolean;
  items: ReminderItem[];
  currency: CurrencyCode;
  masked: boolean;
  onClose: () => void;
  onPayObligation: (row: MonthlyObligationRow) => void;
  onRecordPayout: (row: MonthlyObligationRow) => void;
  onSettleDebt: (row: DebtSummaryRow) => void;
}

export const ReminderCenterModal: React.FC<ReminderCenterModalProps> = ({
  open,
  items,
  currency,
  masked,
  onClose,
  onPayObligation,
  onRecordPayout,
  onSettleDebt,
}) => {
  if (!open) return null;

  const getLabelColor = (sev: ReminderItem['severity']) => {
    if (sev === 'overdue') return 'text-[#B91C1C] dark:text-[#F87171]';
    if (sev === 'today') return 'text-[#B45309] dark:text-[#FBBF24]';
    if (sev === 'payout') return 'text-[#0D6B58] dark:text-[#2EB094]';
    return 'text-[#55645E] dark:text-[#93A69F]';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="مركز التذكيرات"
    >
      <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#E3E9E6] bg-white p-6 sm:rounded-2xl dark:border-[#24322D] dark:bg-[#151F1C]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9F3F0] text-[#0D6B58] dark:bg-[#1D2B26] dark:text-[#2EB094]">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
                مركز التذكيرات
              </h2>
              <p className="text-xs text-[#64756E] dark:text-[#869A93]">
                الالتزامات والديون المتأخرة أو المستحقة خلال 7 أيام
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق مركز التذكيرات"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#55645E] hover:bg-[#F0F4F2] dark:text-[#93A69F]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-[#111D18] dark:text-[#ECF3F0]">
              لا توجد مستحقات عاجلة حالياً
            </p>
            <p className="mt-1 text-xs text-[#64756E] dark:text-[#869A93]">
              جميع التزاماتك وديونك القادمة خلال 7 أيام مسددة أو لم يحن موعدها بعد.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E9EFEC] dark:divide-[#202E29]">
            {items.map((item) => (
              <div key={item.id} className="flex flex-col gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#111D18] dark:text-[#ECF3F0]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#55645E] dark:text-[#93A69F]">
                    <span>{item.subtitle}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{formatDateArabic(item.dateISO)}</span>
                    <span aria-hidden="true"> · </span>
                    <span className={`font-semibold ${getLabelColor(item.severity)}`}>
                      {item.severity === 'payout'
                        ? 'موعد قبض جمعية'
                        : formatDueCountdown(
                            item.daysUntil,
                            item.severity === 'overdue'
                              ? 'overdue'
                              : item.severity === 'today'
                                ? 'today'
                                : 'upcoming',
                          )}
                    </span>
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="text-sm font-bold text-[#111D18] tabular-nums whitespace-nowrap dark:text-[#ECF3F0]">
                    {displayCurrency(item.amount, currency, masked)}
                  </span>

                  {item.kind === 'payout' && item.obligationRow && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onRecordPayout(item.obligationRow!);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[#0D6B58] px-3 text-xs font-semibold text-white dark:bg-[#2EB094] dark:text-[#0B1714] whitespace-nowrap"
                    >
                      <Gift className="h-3.5 w-3.5" />
                      <span>قبض</span>
                    </button>
                  )}

                  {item.kind === 'obligation' && item.obligationRow && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onPayObligation(item.obligationRow!);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[#0D6B58] px-3 text-xs font-semibold text-white dark:bg-[#2EB094] dark:text-[#0B1714] whitespace-nowrap"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>سداد</span>
                    </button>
                  )}

                  {item.kind === 'debt' && item.debtRow && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSettleDebt(item.debtRow!);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#0D6B58] px-3 text-xs font-semibold text-[#0D6B58] dark:border-[#2EB094] dark:text-[#2EB094] whitespace-nowrap"
                    >
                      <HandCoins className="h-3.5 w-3.5" />
                      <span>{item.debtRow.debt.direction === 'lent' ? 'تحصيل' : 'سداد'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
