import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { Transaction, TransactionType, Wallet } from '../types/models';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../types/models';
import { getTodayISO } from '../utils/finance';

interface TransactionModalProps {
  open: boolean;
  editing: Transaction | null;
  defaultType?: TransactionType;
  wallets: Wallet[];
  customIncomeCategories: string[];
  customExpenseCategories: string[];
  onAddCustomCategory: (type: 'income' | 'expense', name: string) => Promise<void>;
  onClose: () => void;
  onSave: (
    data: {
      type: TransactionType;
      amount: number;
      category: string;
      date: string;
      notes: string;
      walletId?: string;
      toWalletId?: string;
    },
    editing?: Transaction | null,
  ) => Promise<void>;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  editing,
  defaultType = 'expense',
  wallets,
  customIncomeCategories,
  customExpenseCategories,
  onAddCustomCategory,
  onClose,
  onSave,
}) => {
  const [type, setType] = useState<TransactionType>(defaultType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[4]);
  const [walletId, setWalletId] = useState<string>('');
  const [toWalletId, setToWalletId] = useState<string>('');
  const [date, setDate] = useState(getTodayISO());
  const [notes, setNotes] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [showNewCat, setShowNewCat] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const isLinked = Boolean(editing?.obligationPaymentId || editing?.debtPaymentId || editing?.isPayout);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setShowNewCat(false);
    setNewCategoryName('');

    const firstWallet = wallets[0]?.id ?? '';
    const secondWallet = wallets[1]?.id ?? wallets[0]?.id ?? '';

    if (editing) {
      setType(editing.type);
      setAmount(String(editing.amount));
      setCategory(editing.category);
      setDate(editing.date);
      setNotes(editing.notes);
      setWalletId(editing.walletId ?? firstWallet);
      setToWalletId(editing.toWalletId ?? secondWallet);
    } else {
      setType(defaultType);
      setAmount('');
      setDate(getTodayISO());
      setNotes('');
      setWalletId(firstWallet);
      setToWalletId(secondWallet);
      if (defaultType === 'income') {
        setCategory(INCOME_CATEGORIES[0]);
      } else if (defaultType === 'transfer') {
        setCategory('تحويل بين المحافظ');
      } else {
        setCategory(EXPENSE_CATEGORIES[4]);
      }
    }
  }, [open, editing, defaultType, wallets]);

  if (!open) return null;

  const baseCategories =
    type === 'income'
      ? [...INCOME_CATEGORIES, ...customIncomeCategories]
      : [...EXPENSE_CATEGORIES, ...customExpenseCategories];
  const categories = Array.from(new Set(baseCategories));
  if (editing && type !== 'transfer' && !categories.includes(editing.category)) {
    categories.push(editing.category);
  }

  const handleTypeChange = (nextType: TransactionType) => {
    if (isLinked) return;
    setType(nextType);
    setShowNewCat(false);
    if (nextType === 'income') setCategory(INCOME_CATEGORIES[0]);
    else if (nextType === 'transfer') setCategory('تحويل بين المحافظ');
    else setCategory(EXPENSE_CATEGORIES[4]);
  };

  const handleAddCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (type === 'transfer') return;
    await onAddCustomCategory(type, trimmed);
    setCategory(trimmed);
    setNewCategoryName('');
    setShowNewCat(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('يرجى إدخال مبلغ صحيح أكبر من صفر.');
      return;
    }
    if (!date) {
      setError('يرجى اختيار التاريخ.');
      return;
    }
    if (wallets.length > 0 && !walletId) {
      setError('يرجى اختيار المحفظة.');
      return;
    }
    if (type === 'transfer') {
      if (wallets.length < 2) {
        setError('يلزم وجود محفظتين على الأقل لإتمام التحويل.');
        return;
      }
      if (walletId === toWalletId) {
        setError('يجب أن تكون المحفظة المحول إليها مختلفة عن المحفظة المصدر.');
        return;
      }
    }

    setSaving(true);
    setError(null);
    try {
      await onSave(
        {
          type,
          amount: Math.round(parsedAmount * 100) / 100,
          category: type === 'transfer' ? 'تحويل بين المحافظ' : category,
          date,
          notes: notes.trim(),
          walletId: walletId || undefined,
          toWalletId: type === 'transfer' ? toWalletId || undefined : undefined,
        },
        editing,
      );
      onClose();
    } catch {
      setError('تعذر حفظ المعاملة محلياً، حاول مرة أخرى.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editing ? 'تعديل معاملة' : 'تسجيل معاملة سريعة'}
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#E3E9E6] bg-white p-6 sm:rounded-2xl dark:border-[#24322D] dark:bg-[#151F1C]">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
            {editing ? 'تعديل المعاملة' : 'تسجيل معاملة سريعة'}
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
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#F1F5F3] p-1 dark:bg-[#0E1513]">
            {(
              [
                { id: 'expense', label: 'مصروف', activeColor: 'text-[#B91C1C] dark:text-[#F87171]' },
                { id: 'income', label: 'دخل', activeColor: 'text-[#0D6B58] dark:text-[#2EB094]' },
                { id: 'transfer', label: 'تحويل', activeColor: 'text-[#1D4ED8] dark:text-[#60A5FA]' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={isLinked && type !== opt.id}
                onClick={() => handleTypeChange(opt.id)}
                className={`min-h-[40px] rounded-lg px-2 text-sm font-semibold transition-colors disabled:opacity-40 whitespace-nowrap ${
                  type === opt.id
                    ? `bg-white shadow-sm dark:bg-[#1D2B26] ${opt.activeColor}`
                    : 'text-[#55645E] hover:text-[#111D18] dark:text-[#93A69F]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="tx-amount" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
              المبلغ
            </label>
            <input
              id="tx-amount"
              type="number"
              step="any"
              min="0"
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="min-h-[48px] w-full rounded-xl border border-[#DCE3E0] bg-white px-4 text-lg font-bold text-[#111D18] tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0] dark:focus:border-[#2EB094]"
            />
          </div>

          {/* Wallet Selection */}
          {wallets.length > 0 && (
            <div className={type === 'transfer' ? 'grid grid-cols-1 gap-3 sm:grid-cols-2' : ''}>
              <div>
                <label htmlFor="tx-wallet" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                  {type === 'income' ? 'إيداع في محفظة' : type === 'transfer' ? 'من محفظة' : 'الخصم من محفظة'}
                </label>
                <select
                  id="tx-wallet"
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

              {type === 'transfer' && (
                <div>
                  <label htmlFor="tx-to-wallet" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                    إلى محفظة
                  </label>
                  <select
                    id="tx-to-wallet"
                    value={toWalletId}
                    onChange={(e) => setToWalletId(e.target.value)}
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
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {type !== 'transfer' && (
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor="tx-category" className="text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                    الفئة
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowNewCat((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D6B58] hover:underline dark:text-[#2EB094]"
                  >
                    <Plus className="h-3 w-3" />
                    <span>فئة جديدة</span>
                  </button>
                </div>
                <select
                  id="tx-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3 text-sm text-[#111D18] outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className={type === 'transfer' ? 'sm:col-span-2' : ''}>
              <label htmlFor="tx-date" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                التاريخ
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3 text-sm text-[#111D18] tabular-nums outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
              />
            </div>
          </div>

          {showNewCat && type !== 'transfer' && (
            <div className="flex gap-2 rounded-xl border border-[#DCE3E0] bg-[#F7FAF8] p-2.5 dark:border-[#24322D] dark:bg-[#0E1513]">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="اسم الفئة الجديدة..."
                aria-label="اسم الفئة الجديدة"
                className="min-h-[38px] flex-1 rounded-lg border border-[#DCE3E0] bg-white px-3 text-sm outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#151F1C] dark:text-[#ECF3F0]"
              />
              <button
                type="button"
                onClick={() => void handleAddCategory()}
                className="min-h-[38px] rounded-lg bg-[#0D6B58] px-3.5 text-xs font-semibold text-white dark:bg-[#2EB094] dark:text-[#0B1714]"
              >
                إضافة
              </button>
            </div>
          )}

          <div>
            <label htmlFor="tx-notes" className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
              ملاحظات (اختياري)
            </label>
            <input
              id="tx-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={type === 'transfer' ? 'سبب التحويل (مثال: سحب نقدي)' : 'وصف مختصر للعملية'}
              className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm text-[#111D18] outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
            />
          </div>

          {isLinked && (
            <p className="text-xs text-[#55645E] dark:text-[#93A69F]">
              هذه المعاملة مرتبطة بالتزام أو دين؛ تعديل المبلغ أو التاريخ أو المحفظة سيحدّث السجل المرتبط تلقائياً.
            </p>
          )}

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
              {saving
                ? 'جارٍ الحفظ...'
                : editing
                  ? 'حفظ التعديلات'
                  : type === 'income'
                    ? 'حفظ الدخل'
                    : type === 'transfer'
                      ? 'تنفيذ التحويل'
                      : 'حفظ المصروف'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
