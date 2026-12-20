import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { CurrencyCode, Transaction, TransactionType, Wallet } from '../types/models';
import { displayCurrency, formatDateArabic, shiftMonthKey } from '../utils/finance';
import { MonthSwitcher } from '../components/MonthSwitcher';

interface TransactionsViewProps {
  monthKey: string;
  onChangeMonth: (next: string) => void;
  currency: CurrencyCode;
  masked: boolean;
  wallets: Wallet[];
  transactions: Transaction[];
  onAdd: (defaultType?: TransactionType) => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  monthKey,
  onChangeMonth,
  currency,
  masked,
  wallets,
  transactions,
  onAdd,
  onEdit,
  onDelete,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [walletFilter, setWalletFilter] = useState<string>('all');
  const [showAllMonths, setShowAllMonths] = useState(false);

  const walletMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const w of wallets) map.set(w.id, w.name);
    return map;
  }, [wallets]);

  const monthScoped = useMemo(() => {
    if (showAllMonths) return transactions;
    return transactions.filter((tx) => tx.date.startsWith(monthKey));
  }, [transactions, monthKey, showAllMonths]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    for (const tx of monthScoped) set.add(tx.category);
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ar'));
  }, [monthScoped]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthScoped.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (walletFilter !== 'all') {
        const matchesSource = tx.walletId === walletFilter;
        const matchesDest = tx.type === 'transfer' && tx.toWalletId === walletFilter;
        if (!matchesSource && !matchesDest) return false;
      }
      if (q) {
        const fromName = tx.walletId ? walletMap.get(tx.walletId) ?? '' : '';
        const toName = tx.toWalletId ? walletMap.get(tx.toWalletId) ?? '' : '';
        const hay = `${tx.notes} ${tx.category} ${fromName} ${toName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [monthScoped, typeFilter, categoryFilter, walletFilter, search, walletMap]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    let transferCount = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') income += tx.amount;
      else if (tx.type === 'expense') expense += tx.amount;
      else transferCount += 1;
    }
    return { income, expense, net: income - expense, transferCount };
  }, [filtered]);

  const getTypeLabel = (type: TransactionType) => {
    if (type === 'income') return 'دخل';
    if (type === 'transfer') return 'تحويل';
    return 'مصروف';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111D18] dark:text-[#ECF3F0]">
            المعاملات اليومية
          </h1>
          <p className="mt-1 text-sm text-[#55645E] dark:text-[#93A69F]">
            تسجيل وتعديل ومراجعة الدخل والمصروفات والتحويلات بين المحافظ
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {!showAllMonths && (
            <MonthSwitcher
              monthKey={monthKey}
              onChange={onChangeMonth}
              shiftMonth={shiftMonthKey}
            />
          )}
          <button
            type="button"
            onClick={() => onAdd('expense')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0D6B58] px-4 py-2 text-sm font-semibold text-white hover:bg-[#095445] dark:bg-[#2EB094] dark:text-[#0B1714] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>معاملة جديدة</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl border border-[#E3E9E6] bg-white p-4 dark:border-[#24322D] dark:bg-[#151F1C]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64756E]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالوصف أو الفئة أو المحفظة..."
              aria-label="بحث في المعاملات"
              className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-[#F6F8F7] pr-10 pl-3.5 text-sm text-[#111D18] outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0] dark:focus:border-[#2EB094]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-[#F1F5F3] p-1 dark:bg-[#0E1513]">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'income', label: 'دخل' },
                  { id: 'expense', label: 'مصروف' },
                  { id: 'transfer', label: 'تحويل' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTypeFilter(t.id)}
                  className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    typeFilter === t.id
                      ? 'bg-white text-[#0D6B58] shadow-sm dark:bg-[#1D2B26] dark:text-[#2EB094]'
                      : 'text-[#55645E] dark:text-[#93A69F]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {wallets.length > 0 && (
              <select
                value={walletFilter}
                onChange={(e) => setWalletFilter(e.target.value)}
                aria-label="تصفية حسب المحفظة"
                className="min-h-[44px] rounded-xl border border-[#DCE3E0] bg-white px-3 text-sm text-[#111D18] outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
              >
                <option value="all">جميع المحافظ</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            )}

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="تصفية حسب الفئة"
              className="min-h-[44px] rounded-xl border border-[#DCE3E0] bg-white px-3 text-sm text-[#111D18] outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
            >
              <option value="all">جميع الفئات</option>
              {availableCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowAllMonths((v) => !v)}
              className={`min-h-[44px] rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                showAllMonths
                  ? 'border-[#0D6B58] bg-[#E9F3F0] text-[#0D6B58] dark:border-[#2EB094] dark:bg-[#1D2B26] dark:text-[#2EB094]'
                  : 'border-[#DCE3E0] bg-white text-[#55645E] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#93A69F]'
              }`}
            >
              {showAllMonths ? 'كل الشهور' : 'الشهر المحدد فقط'}
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-[#EDF2F0] pt-3 text-xs text-[#55645E] tabular-nums dark:border-[#202E29] dark:text-[#93A69F]">
          <span>
            إجمالي الدخل:{' '}
            <strong className="text-[#0D6B58] dark:text-[#2EB094]">
              {displayCurrency(totals.income, currency, masked)}
            </strong>
          </span>
          <span>
            إجمالي المصروفات:{' '}
            <strong className="text-[#B91C1C] dark:text-[#F87171]">
              {displayCurrency(totals.expense, currency, masked)}
            </strong>
          </span>
          <span>
            الصافي:{' '}
            <strong className="text-[#111D18] dark:text-[#ECF3F0]">
              {displayCurrency(totals.net, currency, masked)}
            </strong>
          </span>
          {totals.transferCount > 0 && (
            <span>التحويلات: {totals.transferCount}</span>
          )}
          <span>العدد: {filtered.length} معاملة</span>
        </div>
      </div>

      {/* Transactions List */}
      <div className="rounded-2xl border border-[#E3E9E6] bg-white dark:border-[#24322D] dark:bg-[#151F1C]">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-base font-semibold text-[#111D18] dark:text-[#ECF3F0]">
              لا توجد معاملات مطابقة
            </p>
            <p className="mt-1 text-sm text-[#55645E] dark:text-[#93A69F]">
              ابدأ بتسجيل دخلك أو مصروفاتك أو تحويلاتك بين المحافظ لمتابعة رصيدك بدقة.
            </p>
            <button
              type="button"
              onClick={() => onAdd('expense')}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0D6B58] px-5 py-2 text-sm font-semibold text-white hover:bg-[#095445] dark:bg-[#2EB094] dark:text-[#0B1714]"
            >
              <Plus className="h-4 w-4" />
              <span>تسجيل أول معاملة</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E9EFEC] dark:divide-[#202E29]">
            {filtered.map((tx) => {
              const fromWallet = tx.walletId ? walletMap.get(tx.walletId) : undefined;
              const toWallet = tx.toWalletId ? walletMap.get(tx.toWalletId) : undefined;
              const walletLabel =
                tx.type === 'transfer'
                  ? fromWallet && toWallet
                    ? `${fromWallet} ← ${toWallet}`
                    : fromWallet ?? toWallet ?? ''
                  : fromWallet ?? '';

              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#F9FBFA] dark:hover:bg-[#182420]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#111D18] dark:text-[#ECF3F0]">
                      {tx.notes || tx.category}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#55645E] dark:text-[#93A69F]">
                      <span>{getTypeLabel(tx.type)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tx.category}</span>
                      {walletLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#2E3D37] dark:text-[#CBD7D2]">
                            {walletLabel}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDateArabic(tx.date)}</span>
                      {tx.obligationId && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#0D6B58] dark:text-[#2EB094]">
                            {tx.isPayout ? 'قبض جمعية' : 'مرتبط بالتزام'}
                          </span>
                        </>
                      )}
                      {tx.debtId && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#0D6B58] dark:text-[#2EB094]">
                            {tx.type === 'income' ? 'تحصيل سلفة' : 'مرتبط بدين'}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <span
                      className={`ml-1 text-sm font-bold tabular-nums whitespace-nowrap ${
                        tx.type === 'income'
                          ? 'text-[#0D6B58] dark:text-[#2EB094]'
                          : tx.type === 'transfer'
                            ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                            : 'text-[#B91C1C] dark:text-[#F87171]'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : tx.type === 'transfer' ? '⇄' : '−'}{' '}
                      {displayCurrency(tx.amount, currency, masked)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEdit(tx)}
                      aria-label={`تعديل معاملة ${tx.notes || tx.category}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-[#64756E] hover:bg-[#EDF3F0] hover:text-[#0D6B58] dark:text-[#869A93] dark:hover:bg-[#1D2B26] dark:hover:text-[#2EB094]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(tx)}
                      aria-label={`حذف معاملة ${tx.notes || tx.category}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-[#64756E] hover:bg-[#FEE2E2] hover:text-[#B91C1C] dark:text-[#869A93] dark:hover:bg-[#3A1E1E] dark:hover:text-[#F87171]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
