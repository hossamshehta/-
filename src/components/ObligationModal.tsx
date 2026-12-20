import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Obligation, ObligationType } from '../types/models';
import { OBLIGATION_TYPE_LABELS } from '../types/models';
import { getCurrentMonthKey } from '../utils/finance';

interface ObligationModalProps {
  open: boolean;
  editing: Obligation | null;
  onClose: () => void;
  onSave: (data: Omit<Obligation, 'id' | 'createdAt'>, existingId?: string) => Promise<void>;
}

const OBLIGATION_TYPES: ObligationType[] = ['jamiyya', 'installment', 'bill'];

export const ObligationModal: React.FC<ObligationModalProps> = ({
  open,
  editing,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<ObligationType>('jamiyya');
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const [dueDay, setDueDay] = useState('5');
  const [isOngoing, setIsOngoing] = useState(false);
  const [totalMonths, setTotalMonths] = useState('10');
  const [initialPaidMonths, setInitialPaidMonths] = useState('0');
  const [startMonth, setStartMonth] = useState(getCurrentMonthKey());
  const [payoutMonth, setPayoutMonth] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editing) {
      setName(editing.name);
      setType(editing.type);
      setAmount(String(editing.amount));
      setRecipient(editing.recipient);
      setDueDay(String(editing.dueDay));
      setIsOngoing(editing.totalMonths === null);
      setTotalMonths(editing.totalMonths !== null ? String(editing.totalMonths) : '12');
      setInitialPaidMonths(String(editing.initialPaidMonths));
      setStartMonth(editing.startMonth);
      setPayoutMonth(editing.payoutMonth ?? '');
      setPayoutAmount(editing.payoutAmount ? String(editing.payoutAmount) : '');
      setNotes(editing.notes);
    } else {
      setName('');
      setType('jamiyya');
      setAmount('');
      setRecipient('');
      setDueDay('5');
      setIsOngoing(false);
      setTotalMonths('10');
      setInitialPaidMonths('0');
      setStartMonth(getCurrentMonthKey());
      setPayoutMonth('');
      setPayoutAmount('');
      setNotes('');
    }
  }, [open, editing]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedRecipient = recipient.trim();
    const parsedAmount = Number(amount);
    const parsedDueDay = Number(dueDay);
    const parsedTotal = isOngoing ? null : Number(totalMonths);
    const parsedPaid = Number(initialPaidMonths);
    const parsedPayoutAmount = payoutAmount.trim() ? Number(payoutAmount) : null;

    if (!trimmedName) {
      setError('يرجى إدخال اسم الالتزام.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('يرجى إدخال مبلغ صحيح أكبر من صفر.');
      return;
    }
    if (!trimmedRecipient) {
      setError('يرجى إدخال اسم الشخص أو الجهة المستلمة.');
      return;
    }
    if (!Number.isInteger(parsedDueDay) || parsedDueDay < 1 || parsedDueDay > 31) {
      setError('يوم الاستحقاق يجب أن يكون بين 1 و 31.');
      return;
    }
    if (parsedTotal !== null && (!Number.isInteger(parsedTotal) || parsedTotal < 1 || parsedTotal > 240)) {
      setError('عدد الشهور الإجمالي يجب أن يكون رقماً صحيحاً بين 1 و 240.');
      return;
    }
    if (!Number.isInteger(parsedPaid) || parsedPaid < 0) {
      setError('عدد الشهور المدفوعة لا يمكن أن يكون سالباً.');
      return;
    }
    if (parsedTotal !== null && parsedPaid > parsedTotal) {
      setError('عدد الشهور المدفوعة لا يمكن أن يتجاوز الإجمالي.');
      return;
    }
    if (parsedPayoutAmount !== null && (!Number.isFinite(parsedPayoutAmount) || parsedPayoutAmount <= 0)) {
      setError('مبلغ القبض يجب أن يكون أكبر من صفر.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave(
        {
          name: trimmedName,
          type,
          amount: Math.round(parsedAmount * 100) / 100,
          recipient: trimmedRecipient,
          dueDay: parsedDueDay,
          totalMonths: parsedTotal,
          initialPaidMonths: parsedPaid,
          startMonth: startMonth || getCurrentMonthKey(),
          payoutMonth: type === 'jamiyya' && payoutMonth ? payoutMonth : null,
          payoutAmount: type === 'jamiyya' ? parsedPayoutAmount : null,
          notes: notes.trim(),
        },
        editing?.id,
      );
      onClose();
    } catch {
      setError('تعذر حفظ الالتزام محلياً، حاول مرة أخرى.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editing ? 'تعديل التزام' : 'إضافة التزام جديد'}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#E3E9E6] bg-white p-6 sm:rounded-2xl dark:border-[#24322D] dark:bg-[#151F1C]">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
            {editing ? 'تعديل الالتزام' : 'إضافة التزام دوري جديد'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#55645E] hover:bg-[#F0F4F2] dark:text-[#93A69F] dark:hover:bg-[#1D2B26]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type segmented control */}
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
              نوع الالتزام
            </span>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#F1F5F3] p-1 dark:bg-[#0E1513]">
              {OBLIGATION_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setType(t);
                    if (t === 'bill' && !editing) setIsOngoing(true);
                    else if (t !== 'bill' && !editing) setIsOngoing(false);
                  }}
                  className={`min-h-[40px] rounded-lg px-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                    type === t
                      ? 'bg-white text-[#0D6B58] shadow-sm dark:bg-[#1D2B26] dark:text-[#2EB094]'
                      : 'text-[#55645E] hover:text-[#111D18] dark:text-[#93A69F] dark:hover:text-[#ECF3F0]'
                  }`}
                >
                  {OBLIGATION_TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="ob-name" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                اسم الالتزام
              </label>
              <input
                id="ob-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: جمعية العائلة، قسط السيارة، فاتورة الكهرباء"
                className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm text-[#111D18] outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0] dark:focus:border-[#2EB094]"
              />
            </div>

            <div>
              <label htmlFor="ob-amount" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                المبلغ الشهري
              </label>
              <input
                id="ob-amount"
                type="number"
                step="any"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm text-[#111D18] tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0] dark:focus:border-[#2EB094]"
              />
            </div>

            <div>
              <label htmlFor="ob-due-day" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                يوم الاستحقاق من كل شهر
              </label>
              <input
                id="ob-due-day"
                type="number"
                min="1"
                max="31"
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm text-[#111D18] tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0] dark:focus:border-[#2EB094]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="ob-recipient" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                اسم الشخص أو الجهة المستلمة
              </label>
              <input
                id="ob-recipient"
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="مثال: أم أحمد، شركة الاتصالات، البنك"
                className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm text-[#111D18] outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0] dark:focus:border-[#2EB094]"
              />
            </div>

            <div>
              <label htmlFor="ob-start-month" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                شهر البداية
              </label>
              <input
                id="ob-start-month"
                type="month"
                value={startMonth}
                onChange={(e) => setStartMonth(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm text-[#111D18] tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0] dark:focus:border-[#2EB094]"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#2E3D37] dark:text-[#CBD7D2]">
                <input
                  type="checkbox"
                  checked={isOngoing}
                  onChange={(e) => setIsOngoing(e.target.checked)}
                  className="h-4 w-4 rounded border-[#DCE3E0] accent-[#0D6B58]"
                />
                <span>التزام مستمر بدون عدد شهور محدد</span>
              </label>
            </div>

            {!isOngoing && (
              <>
                <div>
                  <label htmlFor="ob-total-months" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                    عدد الشهور الإجمالي
                  </label>
                  <input
                    id="ob-total-months"
                    type="number"
                    min="1"
                    max="240"
                    value={totalMonths}
                    onChange={(e) => setTotalMonths(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm text-[#111D18] tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0] dark:focus:border-[#2EB094]"
                  />
                </div>

                <div>
                  <label htmlFor="ob-paid-months" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                    شهور مدفوعة سابقاً (قبل التسجيل هنا)
                  </label>
                  <input
                    id="ob-paid-months"
                    type="number"
                    min="0"
                    max="240"
                    value={initialPaidMonths}
                    onChange={(e) => setInitialPaidMonths(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm text-[#111D18] tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0] dark:focus:border-[#2EB094]"
                  />
                </div>
              </>
            )}

            {type === 'jamiyya' && (
              <>
                <div>
                  <label htmlFor="ob-payout-month" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                    شهر القبض (للجمعيات)
                  </label>
                  <input
                    id="ob-payout-month"
                    type="month"
                    value={payoutMonth}
                    onChange={(e) => setPayoutMonth(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm text-[#111D18] tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0] dark:focus:border-[#2EB094]"
                  />
                </div>

                <div>
                  <label htmlFor="ob-payout-amount" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                    إجمالي مبلغ القبض (اختياري)
                  </label>
                  <input
                    id="ob-payout-amount"
                    type="number"
                    step="any"
                    min="0"
                    value={payoutAmount}
                    onChange={(e) => setPayoutAmount(e.target.value)}
                    placeholder="تلقائياً: المبلغ × الشهور"
                    className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm text-[#111D18] tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0] dark:focus:border-[#2EB094]"
                  />
                </div>
              </>
            )}

            <div className="sm:col-span-2">
              <label htmlFor="ob-notes" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                ملاحظات (اختياري)
              </label>
              <textarea
                id="ob-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="طريقة الدفع، رقم الحساب، أو أي تفاصيل إضافية..."
                className="w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 py-2.5 text-sm text-[#111D18] outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0] dark:focus:border-[#2EB094]"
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
              className="min-h-[44px] rounded-xl border border-[#E3E9E6] px-5 py-2 text-sm font-semibold text-[#111D18] hover:bg-[#F0F4F2] dark:border-[#24322D] dark:text-[#ECF3F0] dark:hover:bg-[#1D2B26]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-[#0D6B58] px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#095445] disabled:opacity-60 dark:bg-[#2EB094] dark:text-[#0B1714]"
            >
              {saving ? 'جارٍ الحفظ...' : editing ? 'حفظ التعديلات' : 'إضافة الالتزام'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
