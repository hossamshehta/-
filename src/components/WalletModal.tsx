import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Wallet, WalletType } from '../types/models';
import { WALLET_TYPE_LABELS } from '../types/models';

interface WalletModalProps {
  open: boolean;
  editing: Wallet | null;
  onClose: () => void;
  onSave: (data: { name: string; type: WalletType; initialBalance: number }, existingId?: string) => Promise<void>;
}

const WALLET_TYPES: WalletType[] = ['cash', 'bank', 'ewallet', 'other'];

export const WalletModal: React.FC<WalletModalProps> = ({ open, editing, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<WalletType>('cash');
  const [initialBalance, setInitialBalance] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editing) {
      setName(editing.name);
      setType(editing.type);
      setInitialBalance(String(editing.initialBalance));
    } else {
      setName('');
      setType('ewallet');
      setInitialBalance('0');
    }
  }, [open, editing]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const bal = Number(initialBalance);
    if (!trimmed) {
      setError('يرجى إدخال اسم المحفظة.');
      return;
    }
    if (!Number.isFinite(bal)) {
      setError('يرجى إدخال رصيد افتتاحي صحيح.');
      return;
    }
    setSaving(true);
    try {
      await onSave({ name: trimmed, type, initialBalance: Math.round(bal * 100) / 100 }, editing?.id);
      onClose();
    } catch {
      setError('تعذر حفظ المحفظة محلياً.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editing ? 'تعديل محفظة' : 'إضافة محفظة جديدة'}
    >
      <div className="w-full max-w-md rounded-t-3xl border border-[#E3E9E6] bg-white p-6 sm:rounded-2xl dark:border-[#24322D] dark:bg-[#151F1C]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
            {editing ? 'تعديل المحفظة' : 'إضافة محفظة جديدة'}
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
          <div>
            <label htmlFor="w-name" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
              اسم المحفظة / الحساب
            </label>
            <input
              id="w-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: فودافون كاش، بنك مصر، مصروف البيت"
              className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
            />
          </div>

          <div>
            <label htmlFor="w-type" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
              النوع
            </label>
            <select
              id="w-type"
              value={type}
              onChange={(e) => setType(e.target.value as WalletType)}
              className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3 text-sm outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
            >
              {WALLET_TYPES.map((t) => (
                <option key={t} value={t}>
                  {WALLET_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="w-bal" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
              الرصيد الافتتاحي
            </label>
            <input
              id="w-bal"
              type="number"
              step="any"
              value={initialBalance}
              onChange={(e) => setInitialBalance(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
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
              {saving ? 'جارٍ الحفظ...' : editing ? 'حفظ' : 'إضافة المحفظة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
