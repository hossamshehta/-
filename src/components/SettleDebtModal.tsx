import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { CurrencyCode, Wallet } from '../types/models';
import type { DebtSummaryRow } from '../utils/finance';
import { formatCurrency, getTodayISO } from '../utils/finance';

interface SettleDebtModalProps {
  open: boolean;
  row: DebtSummaryRow | null;
  currency: CurrencyCode;
  wallets: Wallet[];
  onClose: () => void;
  onConfirm: (data: {
    row: DebtSummaryRow;
    amount: number;
    walletId?: string;
    paidDateISO: string;
    notes: string;
  }) => Promise<void>;
}

export const SettleDebtModal: React.FC<SettleDebtModalProps> = ({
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
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !row) return;
    setAmount(String(row.remainingAmount));
    setWalletId(wallets.find((w) => w.type === 'bank')?.id ?? wallets[0]?.id ?? '');
    setPaidDate(getTodayISO());
    setNotes('');
    setError(null);
  }, [open, row, wallets]);

  if (!open || !row) return null;

  const isLent = row.debt.direction === 'lent';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('يرجى إدخال مبلغ صحيح أكبر من صفر.');
      return;
    }
    if (parsed > row.remainingAmount + 0.01) {
      setError(`المبلغ يتجاوز المتبقي (${formatCurrency(row.remainingAmount, currency)}).`);
      return;
    }

    setSaving(true);
    try {
      await onConfirm({
        row,
        amount: Math.round(parsed * 100) / 100,
        walletId: walletId || undefined,
        paidDateISO: paidDate || getTodayISO(),
        notes: notes.trim(),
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
      aria-label={isLent ? `تحصيل من ${row.debt.personName}` : `سداد إلى ${row.debt.personName}`}
    >
      <div className="w-full max-w-md rounded-t-3xl border border-[#E3E9E6] bg-white p-6 sm:rounded-2xl dark:border-[#24322D] dark:bg-[#151F1C]">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
              {isLent ? `تحصيل سلفة من ${row.debt.personName}` : `سداد دين إلى ${row.debt.personName}`}
            </h2>
            <p className="mt-0.5 text-xs text-[#55645E] tabular-nums dark:text-[#93A69F]">
              المتبقي: {formatCurrency(row.remainingAmount, currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#55645E] hover:bg-[#F0F4F2] dark:text-[#93A69F]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="settle-amount" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
              المبلغ (كامل أو جزئي)
            </label>
            <input
              id="settle-amount"
              type="number"
              step="any"
              min="0"
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#DCE3E0] bg-white px-4 text-lg font-bold tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {wallets.length > 0 && (
              <div>
                <label htmlFor="settle-wallet" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                  {isLent ? 'إيداع في محفظة' : 'الخصم من محفظة'}
                </label>
                <select
                  id="settle-wallet"
                  value={walletId}
                  onChange={(e) => setWalletId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3 text-sm outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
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
              <label htmlFor="settle-date" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                التاريخ
              </label>
              <input
                id="settle-date"
                type="date"
                value={paidDate}
                onChange={(e) => setPaidDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3 text-sm tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="settle-notes" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
              ملاحظات (اختياري)
            </label>
            <input
              id="settle-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={isLent ? 'تحصيل دفعة' : 'سداد دفعة'}
              className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
            />
          </div>

          {error && (
            <p className="text-sm font-medium text-[#B91C1C] dark:text-[#F87171]" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-[#E3E9E6] px-5 text-sm font-semibold text-[#111D18] dark:border-[#24322D] dark:text-[#ECF3F0]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-[#0D6B58] px-6 text-sm font-semibold text-white dark:bg-[#2EB094] dark:text-[#0B1714]"
            >
              {saving ? 'جارٍ التسجيل...' : isLent ? 'تسجيل التحصيل' : 'تسجيل السداد'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
