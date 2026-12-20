import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { DebtDirection, DebtRecord } from '../types/models';

interface DebtModalProps {
  open: boolean;
  editing: DebtRecord | null;
  onClose: () => void;
  onSave: (
    data: Omit<DebtRecord, 'id' | 'createdAt'>,
    existingId?: string,
  ) => Promise<void>;
}

export const DebtModal: React.FC<DebtModalProps> = ({ open, editing, onClose, onSave }) => {
  const [direction, setDirection] = useState<DebtDirection>('lent');
  const [personName, setPersonName] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [initialPaidAmount, setInitialPaidAmount] = useState('0');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editing) {
      setDirection(editing.direction);
      setPersonName(editing.personName);
      setTotalAmount(String(editing.totalAmount));
      setInitialPaidAmount(String(editing.initialPaidAmount));
      setDueDate(editing.dueDate ?? '');
      setNotes(editing.notes);
    } else {
      setDirection('lent');
      setPersonName('');
      setTotalAmount('');
      setInitialPaidAmount('0');
      setDueDate('');
      setNotes('');
    }
  }, [open, editing]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = personName.trim();
    const parsedTotal = Number(totalAmount);
    const parsedPaid = Number(initialPaidAmount);

    if (!trimmedName) {
      setError('يرجى إدخال اسم الشخص أو الجهة.');
      return;
    }
    if (!Number.isFinite(parsedTotal) || parsedTotal <= 0) {
      setError('يرجى إدخال مبلغ صحيح أكبر من صفر.');
      return;
    }
    if (!Number.isFinite(parsedPaid) || parsedPaid < 0 || parsedPaid > parsedTotal) {
      setError('المبلغ المسدد سابقاً يجب أن يكون بين 0 وإجمالي المبلغ.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          direction,
          personName: trimmedName,
          totalAmount: Math.round(parsedTotal * 100) / 100,
          initialPaidAmount: Math.round(parsedPaid * 100) / 100,
          dueDate: dueDate || null,
          notes: notes.trim(),
        },
        editing?.id,
      );
      onClose();
    } catch {
      setError('تعذر حفظ السجل محلياً.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editing ? 'تعديل دين أو سلفة' : 'إضافة دين أو سلفة'}
    >
      <div className="w-full max-w-md rounded-t-3xl border border-[#E3E9E6] bg-white p-6 sm:rounded-2xl dark:border-[#24322D] dark:bg-[#151F1C]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
            {editing ? 'تعديل السجل' : 'تسجيل دين أو سلفة'}
          </h2>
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
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F1F5F3] p-1 dark:bg-[#0E1513]">
            <button
              type="button"
              onClick={() => setDirection('lent')}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
                direction === 'lent'
                  ? 'bg-white text-[#0D6B58] shadow-sm dark:bg-[#1D2B26] dark:text-[#2EB094]'
                  : 'text-[#55645E] dark:text-[#93A69F]'
              }`}
            >
              لي عند الغير (سلفة)
            </button>
            <button
              type="button"
              onClick={() => setDirection('borrowed')}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
                direction === 'borrowed'
                  ? 'bg-white text-[#B91C1C] shadow-sm dark:bg-[#1D2B26] dark:text-[#F87171]'
                  : 'text-[#55645E] dark:text-[#93A69F]'
              }`}
            >
              عليّ للغير (دين)
            </button>
          </div>

          <div>
            <label htmlFor="debt-person" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
              اسم الشخص أو الجهة
            </label>
            <input
              id="debt-person"
              type="text"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              placeholder="مثال: أحمد سامي"
              className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="debt-total" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                المبلغ الإجمالي
              </label>
              <input
                id="debt-total"
                type="number"
                step="any"
                min="0"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
              />
            </div>

            <div>
              <label htmlFor="debt-paid" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                مسدد سابقاً
              </label>
              <input
                id="debt-paid"
                type="number"
                step="any"
                min="0"
                value={initialPaidAmount}
                onChange={(e) => setInitialPaidAmount(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="debt-due" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
              موعد السداد المتوقع (اختياري)
            </label>
            <input
              id="debt-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
            />
          </div>

          <div>
            <label htmlFor="debt-notes" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
              ملاحظات (اختياري)
            </label>
            <input
              id="debt-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="تفاصيل إضافية"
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
              {saving ? 'جارٍ الحفظ...' : editing ? 'حفظ التعديلات' : 'حفظ السجل'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
