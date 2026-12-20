import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { CurrencyCode, Wallet } from '../types/models';
import type { MonthlyObligationRow } from '../utils/finance';
import { formatCurrency, formatMonthLabel, getTodayISO } from '../utils/finance';

interface PayObligationModalProps {
  open: boolean;
  row: MonthlyObligationRow | null;
  currency: CurrencyCode;
  wallets: Wallet[];
  onClose: () => void;
  onConfirm: (data: {
    row: MonthlyObligationRow;
    amount: number;
    walletId?: string;
    paidDateISO: string;
    isPartial: boolean;
  }) => Promise<void>;
}

export const PayObligationModal: React.FC<PayObligationModalProps> = ({
  open,
  row,
  currency,
  wallets,
  onClose,
  onConfirm,
}) => {
  const [amount, setAmount] = useState('');
  const [walletId, setWalletId] = useState('');
  const [paidDate, setPaidDate] = useState(getTodayISO());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !row) return;
    setAmount(String(row.remainingForMonth));
    setWalletId(wallets.find((w) => w.type === 'bank')?.id ?? wallets[0]?.id ?? '');
    setPaidDate(getTodayISO());
    setError(null);
  }, [open, row, wallets]);

  if (!open || !row) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('يرجى إدخال مبلغ صحيح أكبر من صفر.');
      return;
    }
    if (parsed > row.remainingForMonth + 0.01) {
      setError(`المبلغ يتجاوز المتبقي لهذا الشهر (${formatCurrency(row.remainingForMonth, currency)}).`);
      return;
    }

    const isPartial = parsed < row.remainingForMonth - 0.004 || row.paidForMonth > 0;
    setSaving(true);
    setError(null);
    try {
      await onConfirm({
        row,
        amount: Math.round(parsed * 100) / 100,
        walletId: walletId || undefined,
        paidDateISO: paidDate || getTodayISO(),
        isPartial,
      });
      onClose();
    } catch {
      setError('تعذر تسجيل الدفعة محلياً.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`سداد ${row.obligation.name}`}
    >
      <div className="w-full max-w-md rounded-t-3xl border border-[#E3E9E6] bg-white p-6 sm:rounded-2xl dark:border-[#24322D] dark:bg-[#151F1C]">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
              سداد {row.obligation.name}
            </h2>
            <p className="mt-0.5 text-xs text-[#55645E] dark:text-[#93A69F]">
              {row.obligation.recipient} · {formatMonthLabel(row.monthKey)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#55645E] hover:bg-[#F0F4F2] dark:text-[#93A69F] dark:hover:bg-[#1D2B26]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 flex items-center justify-between rounded-xl bg-[#F4F7F5] px-4 py-3 text-xs tabular-nums dark:bg-[#0E1513]">
          <span className="text-[#55645E] dark:text-[#93A69F]">
            المبلغ الشهري: <strong className="text-[#111D18] dark:text-[#ECF3F0]">{formatCurrency(row.obligation.amount, currency)}</strong>
          </span>
          <span className="text-[#55645E] dark:text-[#93A69F]">
            المتبقي الآن: <strong className="text-[#0D6B58] dark:text-[#2EB094]">{formatCurrency(row.remainingForMonth, currency)}</strong>
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="pay-amount" className="text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                المبلغ المدفوع (كامل أو جزئي)
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAmount(String(Math.round((row.remainingForMonth / 2) * 100) / 100))}
                  className="text-xs font-semibold text-[#0D6B58] hover:underline dark:text-[#2EB094]"
                >
                  نصف المبلغ
                </button>
                <button
                  type="button"
                  onClick={() => setAmount(String(row.remainingForMonth))}
                  className="text-xs font-semibold text-[#0D6B58] hover:underline dark:text-[#2EB094]"
                >
                  كامل المتبقي
                </button>
              </div>
            </div>
            <input
              id="pay-amount"
              type="number"
              step="any"
              min="0"
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#DCE3E0] bg-white px-4 text-lg font-bold text-[#111D18] tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {wallets.length > 0 && (
              <div>
                <label htmlFor="pay-wallet" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                  الخصم من محفظة
                </label>
                <select
                  id="pay-wallet"
                  value={walletId}
                  onChange={(e) => setWalletId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3 text-sm text-[#111D18] outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="pay-date" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                تاريخ الدفع
              </label>
              <input
                id="pay-date"
                type="date"
                value={paidDate}
                onChange={(e) => setPaidDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3 text-sm text-[#111D18] tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
              />
            </div>
          </div>

          {error && (
            <p className="text-sm font-medium text-[#B91C1C] dark:text-[#F87171]" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-[#E3E9E6] px-5 py-2 text-sm font-semibold text-[#111D18] hover:bg-[#F0F4F2] dark:border-[#24322D] dark:text-[#ECF3F0]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-[#0D6B58] px-6 py-2 text-sm font-semibold text-white hover:bg-[#095445] disabled:opacity-60 dark:bg-[#2EB094] dark:text-[#0B1714]"
            >
              {saving ? 'جارٍ التسجيل...' : 'تأكيد السداد'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
