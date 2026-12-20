/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActiveTab,
  AppSettings,
  DebtPayment,
  DebtRecord,
  EncryptedBackupEnvelope,
  Obligation,
  ObligationPayment,
  Transaction,
  TransactionType,
  Wallet,
  WalletType,
} from './types/models';
import { DEFAULT_SETTINGS } from './types/models';
import {
  buildBackupPayload,
  deleteDebtAtomic,
  deleteObligationAtomic,
  deleteTransactionAtomic,
  deleteWallet,
  generateId,
  loadAllData,
  recordDebtPaymentAtomic,
  recordJamiyyaPayoutAtomic,
  recordObligationPaymentAtomic,
  replaceAllData,
  saveDebt,
  saveObligation,
  saveSettings,
  saveTransaction,
  saveWallet,
  unmarkObligationPaidAtomic,
  validateBackupPayload,
} from './db/database';
import { createSeedData } from './db/seed';
import type { DebtSummaryRow, MonthlyObligationRow } from './utils/finance';
import {
  buildDebtSummaryRows,
  buildMonthlyObligationRows,
  buildReminderItems,
  buildSixMonthForecast,
  buildSixMonthTrend,
  computeCurrentBalance,
  computeMonthlyStats,
  computeWalletBalances,
  getCurrentMonthKey,
  getTodayISO,
} from './utils/finance';
import {
  decryptBackupJSON,
  encryptBackupJSON,
  isEncryptedBackupEnvelope,
} from './utils/security';
import { AppShell } from './components/AppShell';
import { DecryptPromptModal, ExportBackupModal } from './components/BackupModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DebtModal } from './components/DebtModal';
import { LockScreen } from './components/LockScreen';
import { ObligationModal } from './components/ObligationModal';
import { PayObligationModal } from './components/PayObligationModal';
import { ReminderCenterModal } from './components/ReminderCenterModal';
import { SettleDebtModal } from './components/SettleDebtModal';
import { TransactionModal } from './components/TransactionModal';
import { WalletModal } from './components/WalletModal';
import { DashboardView } from './views/DashboardView';
import { DebtsView } from './views/DebtsView';
import { MonthlySummaryView } from './views/MonthlySummaryView';
import { ObligationsView } from './views/ObligationsView';
import { SettingsView } from './views/SettingsView';
import { TransactionsView } from './views/TransactionsView';

type PendingConfirm =
  | { kind: 'delete-obligation'; obligation: Obligation }
  | { kind: 'delete-transaction'; transaction: Transaction }
  | { kind: 'delete-wallet'; wallet: Wallet }
  | { kind: 'delete-debt'; debt: DebtRecord }
  | { kind: 'reset-demo' }
  | { kind: 'clear-all' }
  | null;

export default function App() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [payments, setPayments] = useState<ObligationPayment[]>([]);
  const [debts, setDebts] = useState<DebtRecord[]>([]);
  const [debtPayments, setDebtPayments] = useState<DebtPayment[]>([]);

  const [isLocked, setIsLocked] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthKey());

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalDefaultType, setTxModalDefaultType] = useState<TransactionType>('expense');
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  const [obModalOpen, setObModalOpen] = useState(false);
  const [editingObligation, setEditingObligation] = useState<Obligation | null>(null);

  const [payingObligationRow, setPayingObligationRow] = useState<MonthlyObligationRow | null>(null);

  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);

  const [debtModalOpen, setDebtModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<DebtRecord | null>(null);
  const [settlingDebtRow, setSettlingDebtRow] = useState<DebtSummaryRow | null>(null);

  const [remindersOpen, setRemindersOpen] = useState(false);
  const [exportBackupOpen, setExportBackupOpen] = useState(false);
  const [pendingEncryptedEnvelope, setPendingEncryptedEnvelope] =
    useState<EncryptedBackupEnvelope | null>(null);

  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const idleTimerRef = useRef<number | null>(null);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3200);
    return () => clearTimeout(t);
  }, [notice]);

  const reloadDatabase = useCallback(async (respectLock: boolean) => {
    const data = await loadAllData();
    setSettings(data.settings);
    setWallets(data.wallets);
    setTransactions(data.transactions);
    setObligations(data.obligations);
    setPayments(data.payments);
    setDebts(data.debts);
    setDebtPayments(data.debtPayments);
    if (respectLock && data.settings.pinEnabled && data.settings.pinHash && data.settings.pinSalt) {
      setIsLocked(true);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await reloadDatabase(true);
      } catch {
        if (active) setLoadError('تعذر فتح قاعدة البيانات المحلية على المتصفح.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [reloadDatabase]);

  // Sync Tailwind v4 class-based dark mode with stored setting
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Auto-lock on inactivity and when backgrounded/hidden
  useEffect(() => {
    const shouldAutoLock =
      settings.pinEnabled &&
      Boolean(settings.pinHash && settings.pinSalt) &&
      settings.autoLockMinutes > 0 &&
      !isLocked;

    if (!shouldAutoLock) {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      return;
    }

    const timeoutMs = settings.autoLockMinutes * 60_000;

    const resetTimer = () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        setIsLocked(true);
      }, timeoutMs);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        setIsLocked(true);
      }
    };

    resetTimer();
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    for (const evt of events) {
      window.addEventListener(evt, resetTimer, { passive: true });
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      for (const evt of events) {
        window.removeEventListener(evt, resetTimer);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [settings.pinEnabled, settings.pinHash, settings.pinSalt, settings.autoLockMinutes, isLocked]);

  const todayISO = getTodayISO();
  const masked = settings.privacyMasked;

  const walletSummaries = useMemo(
    () => computeWalletBalances(wallets, transactions),
    [wallets, transactions],
  );

  const currentBalance = useMemo(
    () => computeCurrentBalance(wallets, transactions),
    [wallets, transactions],
  );

  const monthlyRows = useMemo(
    () =>
      buildMonthlyObligationRows(obligations, payments, transactions, selectedMonth, todayISO),
    [obligations, payments, transactions, selectedMonth, todayISO],
  );

  const monthlyStats = useMemo(
    () =>
      computeMonthlyStats(
        selectedMonth,
        wallets,
        transactions,
        obligations,
        payments,
        todayISO,
      ),
    [selectedMonth, wallets, transactions, obligations, payments, todayISO],
  );

  const trendPoints = useMemo(
    () => buildSixMonthTrend(selectedMonth, transactions),
    [selectedMonth, transactions],
  );

  const forecastPoints = useMemo(
    () =>
      buildSixMonthForecast(
        selectedMonth,
        currentBalance,
        obligations,
        payments,
        transactions,
        todayISO,
      ),
    [selectedMonth, currentBalance, obligations, payments, transactions, todayISO],
  );

  const debtRows = useMemo(
    () => buildDebtSummaryRows(debts, debtPayments, todayISO),
    [debts, debtPayments, todayISO],
  );

  const currentMonthRowsForReminders = useMemo(() => {
    const currentMk = getCurrentMonthKey();
    if (currentMk === selectedMonth) return monthlyRows;
    return buildMonthlyObligationRows(obligations, payments, transactions, currentMk, todayISO);
  }, [selectedMonth, monthlyRows, obligations, payments, transactions, todayISO]);

  const reminderItems = useMemo(
    () => buildReminderItems(currentMonthRowsForReminders, debtRows, 7),
    [currentMonthRowsForReminders, debtRows],
  );

  const handleUpdateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      const next: AppSettings = { ...settings, ...patch, id: 'main' };
      await saveSettings(next);
      setSettings(next);
    },
    [settings],
  );

  const handleTogglePrivacy = () => {
    void handleUpdateSettings({ privacyMasked: !settings.privacyMasked });
  };

  const handleOpenQuickTx = (defaultType: TransactionType = 'expense') => {
    setEditingTransaction(null);
    setTxModalDefaultType(defaultType);
    setTxModalOpen(true);
  };

  const handleEditTransaction = (tx: Transaction) => {
    setEditingTransaction(tx);
    setTxModalDefaultType(tx.type);
    setTxModalOpen(true);
  };

  const handleSaveTransaction = async (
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
  ) => {
    const item: Transaction = editing
      ? {
          ...editing,
          ...data,
        }
      : {
          id: generateId('tx'),
          ...data,
          createdAt: new Date().toISOString(),
        };
    await saveTransaction(item);
    await reloadDatabase(false);
    if (editing) {
      showNotice('تم تعديل المعاملة وتحديث الأرصدة.');
    } else if (data.type === 'income') {
      showNotice('تم تسجيل الدخل وتحديث الرصيد.');
    } else if (data.type === 'transfer') {
      showNotice('تم تنفيذ التحويل بين المحفظتين.');
    } else {
      showNotice('تم تسجيل المصروف وتحديث الرصيد.');
    }
  };

  const handleSaveObligation = async (
    data: Omit<Obligation, 'id' | 'createdAt'>,
    existingId?: string,
  ) => {
    const existing = existingId ? obligations.find((o) => o.id === existingId) : null;
    const item: Obligation = {
      id: existing?.id ?? generateId('ob'),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      ...data,
    };
    await saveObligation(item);
    await reloadDatabase(false);
    showNotice(existing ? 'تم تحديث بيانات الالتزام.' : 'تمت إضافة الالتزام بنجاح.');
  };

  const handlePayObligationConfirm = async (data: {
    row: MonthlyObligationRow;
    amount: number;
    walletId?: string;
    paidDateISO: string;
    isPartial: boolean;
  }) => {
    await recordObligationPaymentAtomic(
      data.row.obligation,
      data.row.monthKey,
      data.amount,
      data.walletId,
      data.paidDateISO,
      data.isPartial,
    );
    await reloadDatabase(false);
    showNotice(
      data.isPartial
        ? `تم تسجيل دفعة جزئية لـ «${data.row.obligation.name}» وخصمها من المحفظة.`
        : `تم تسجيل دفع «${data.row.obligation.name}» وخصمه من المحفظة.`,
    );
  };

  const handleUnmarkPaid = async (row: MonthlyObligationRow) => {
    await unmarkObligationPaidAtomic(row.obligation.id, row.monthKey);
    await reloadDatabase(false);
    showNotice(`تم إلغاء دفعات «${row.obligation.name}» لهذا الشهر واستعادة المبلغ.`);
  };

  const handleRecordPayout = async (row: MonthlyObligationRow) => {
    const amount = row.payoutAmount ?? row.obligation.amount;
    const targetWalletId = wallets.find((w) => w.type === 'bank')?.id ?? wallets[0]?.id;
    await recordJamiyyaPayoutAtomic(
      row.obligation,
      row.monthKey,
      amount,
      targetWalletId,
      getTodayISO(),
    );
    await reloadDatabase(false);
    showNotice(`تم تسجيل استلام قبض «${row.obligation.name}» وإضافته للرصيد.`);
  };

  const handleSaveWallet = async (
    data: { name: string; type: WalletType; initialBalance: number },
    existingId?: string,
  ) => {
    const existing = existingId ? wallets.find((w) => w.id === existingId) : null;
    const item: Wallet = {
      id: existing?.id ?? generateId('w'),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      ...data,
    };
    await saveWallet(item);
    await reloadDatabase(false);
    showNotice(existing ? 'تم تحديث بيانات المحفظة.' : 'تمت إضافة المحفظة الجديدة.');
  };

  const handleSaveDebt = async (
    data: Omit<DebtRecord, 'id' | 'createdAt'>,
    existingId?: string,
  ) => {
    const existing = existingId ? debts.find((d) => d.id === existingId) : null;
    const item: DebtRecord = {
      id: existing?.id ?? generateId('debt'),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      ...data,
    };
    await saveDebt(item);
    await reloadDatabase(false);
    showNotice(existing ? 'تم تحديث السجل.' : 'تمت إضافة الدين/السلفة.');
  };

  const handleSettleDebtConfirm = async (data: {
    row: DebtSummaryRow;
    amount: number;
    walletId?: string;
    paidDateISO: string;
    notes: string;
  }) => {
    await recordDebtPaymentAtomic(
      data.row.debt,
      data.amount,
      data.walletId,
      data.paidDateISO,
      data.notes,
    );
    await reloadDatabase(false);
    showNotice(
      data.row.debt.direction === 'lent'
        ? `تم تسجيل تحصيل دفعة من «${data.row.debt.personName}».`
        : `تم تسجيل سداد دفعة إلى «${data.row.debt.personName}».`,
    );
  };

  const handleAddCustomCategory = async (type: 'income' | 'expense', name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (type === 'income') {
      if (settings.customIncomeCategories.includes(trimmed)) return;
      await handleUpdateSettings({
        customIncomeCategories: [...settings.customIncomeCategories, trimmed],
      });
    } else {
      if (settings.customExpenseCategories.includes(trimmed)) return;
      await handleUpdateSettings({
        customExpenseCategories: [...settings.customExpenseCategories, trimmed],
      });
    }
    showNotice(`تمت إضافة فئة «${trimmed}».`);
  };

  const handleRemoveCustomCategory = async (type: 'income' | 'expense', name: string) => {
    if (type === 'income') {
      await handleUpdateSettings({
        customIncomeCategories: settings.customIncomeCategories.filter((c) => c !== name),
      });
    } else {
      await handleUpdateSettings({
        customExpenseCategories: settings.customExpenseCategories.filter((c) => c !== name),
      });
    }
    showNotice(`تمت إزالة فئة «${name}».`);
  };

  const downloadJsonFile = (filename: string, data: unknown) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getCurrentPayload = () =>
    buildBackupPayload({
      settings,
      wallets,
      transactions,
      obligations,
      payments,
      debts,
      debtPayments,
    });

  const handleExportPlainBackup = () => {
    downloadJsonFile(`daftar-backup-${getTodayISO()}.json`, getCurrentPayload());
    showNotice('تم تصدير النسخة الاحتياطية على جهازك.');
  };

  const handleExportEncryptedBackup = async (passphrase: string) => {
    const envelope = await encryptBackupJSON(getCurrentPayload(), passphrase);
    downloadJsonFile(`daftar-backup-encrypted-${getTodayISO()}.json`, envelope);
    showNotice('تم تصدير النسخة الاحتياطية المشفّرة (AES-256).');
  };

  const applyValidatedBackup = async (rawParsed: unknown): Promise<boolean> => {
    const parsed = validateBackupPayload(rawParsed);
    if (!parsed) {
      showNotice('ملف النسخة الاحتياطية غير صالح.');
      return false;
    }
    const now = new Date().toISOString();
    const fallbackWallets: Wallet[] =
      parsed.wallets.length > 0
        ? parsed.wallets
        : [
            {
              id: 'w-cash-default',
              name: 'كاش (نقدي)',
              type: 'cash',
              initialBalance: 0,
              createdAt: now,
            },
            {
              id: 'w-bank-default',
              name: 'الحساب البنكي',
              type: 'bank',
              initialBalance:
                typeof parsed.settings.openingBalance === 'number'
                  ? parsed.settings.openingBalance
                  : 0,
              createdAt: now,
            },
          ];

    const mergedSettings: AppSettings = {
      ...settings,
      ...parsed.settings,
      id: 'main',
      seeded: true,
      migratedV2: true,
      // Keep current local lock intact for safety
      pinEnabled: settings.pinEnabled,
      pinHash: settings.pinHash,
      pinSalt: settings.pinSalt,
      biometricEnabled: settings.biometricEnabled,
      biometricCredentialId: settings.biometricCredentialId,
    };

    await replaceAllData(
      mergedSettings,
      fallbackWallets,
      parsed.transactions,
      parsed.obligations,
      parsed.obligationPayments,
      parsed.debts,
      parsed.debtPayments,
    );
    await reloadDatabase(false);
    showNotice('تمت استعادة النسخة الاحتياطية بنجاح.');
    return true;
  };

  const handleImportBackupFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsedJson = JSON.parse(text);
      if (isEncryptedBackupEnvelope(parsedJson)) {
        setPendingEncryptedEnvelope(parsedJson);
        return;
      }
      await applyValidatedBackup(parsedJson);
    } catch {
      showNotice('تعذر قراءة ملف النسخة الاحتياطية.');
    }
  };

  const handleDecryptBackup = async (passphrase: string): Promise<boolean> => {
    if (!pendingEncryptedEnvelope) return false;
    try {
      const decrypted = await decryptBackupJSON(pendingEncryptedEnvelope, passphrase);
      const ok = await applyValidatedBackup(decrypted);
      if (ok) setPendingEncryptedEnvelope(null);
      return ok;
    } catch {
      return false;
    }
  };

  const executeConfirm = async () => {
    if (!pendingConfirm) return;
    if (pendingConfirm.kind === 'delete-obligation') {
      await deleteObligationAtomic(pendingConfirm.obligation.id);
      await reloadDatabase(false);
      showNotice('تم حذف الالتزام.');
    } else if (pendingConfirm.kind === 'delete-transaction') {
      await deleteTransactionAtomic(pendingConfirm.transaction.id);
      await reloadDatabase(false);
      showNotice('تم حذف المعاملة وتحديث الرصيد.');
    } else if (pendingConfirm.kind === 'delete-wallet') {
      await deleteWallet(pendingConfirm.wallet.id);
      await reloadDatabase(false);
      showNotice('تم حذف المحفظة.');
    } else if (pendingConfirm.kind === 'delete-debt') {
      await deleteDebtAtomic(pendingConfirm.debt.id);
      await reloadDatabase(false);
      showNotice('تم حذف سجل الدين.');
    } else if (pendingConfirm.kind === 'reset-demo') {
      const seed = createSeedData();
      const nextSettings: AppSettings = {
        ...settings,
        openingBalance: seed.openingBalance,
        seeded: true,
        migratedV2: true,
      };
      await replaceAllData(
        nextSettings,
        seed.wallets,
        seed.transactions,
        seed.obligations,
        seed.payments,
        seed.debts,
        seed.debtPayments,
      );
      await reloadDatabase(false);
      showNotice('تمت استعادة البيانات التجريبية.');
    } else if (pendingConfirm.kind === 'clear-all') {
      const nextSettings: AppSettings = {
        ...settings,
        openingBalance: 0,
        customIncomeCategories: [],
        customExpenseCategories: [],
        seeded: true,
        migratedV2: true,
      };
      const defaultWallet: Wallet = {
        id: 'w-cash-default',
        name: 'كاش (نقدي)',
        type: 'cash',
        initialBalance: 0,
        createdAt: new Date().toISOString(),
      };
      await replaceAllData(nextSettings, [defaultWallet], [], [], [], [], []);
      await reloadDatabase(false);
      showNotice('تم مسح جميع البيانات المحلية.');
    }
    setPendingConfirm(null);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8F7] text-sm font-semibold text-[#55645E] dark:bg-[#0E1513] dark:text-[#93A69F]">
        جارٍ فتح قاعدة البيانات المحلية...
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8F7] p-6 text-center dark:bg-[#0E1513]">
        <div className="max-w-sm rounded-2xl border border-[#E3E9E6] bg-white p-6 dark:border-[#24322D] dark:bg-[#151F1C]">
          <h1 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">تعذر تشغيل التطبيق</h1>
          <p className="mt-2 text-sm text-[#55645E] dark:text-[#93A69F]">{loadError}</p>
        </div>
      </div>
    );
  }

  if (isLocked && settings.pinEnabled && settings.pinHash && settings.pinSalt) {
    return (
      <LockScreen
        pinSalt={settings.pinSalt}
        pinHash={settings.pinHash}
        biometricEnabled={settings.biometricEnabled}
        biometricCredentialId={settings.biometricCredentialId}
        onUnlock={() => setIsLocked(false)}
      />
    );
  }

  const confirmDialogProps = (() => {
    if (!pendingConfirm) return null;
    switch (pendingConfirm.kind) {
      case 'delete-obligation':
        return {
          title: 'حذف الالتزام',
          description: `هل تريد حذف «${pendingConfirm.obligation.name}» نهائياً؟ ستظل معاملات الدفع السابقة مسجلة في سجل المعاملات للحفاظ على دقة الرصيد.`,
          confirmLabel: 'حذف الالتزام',
          danger: true,
        };
      case 'delete-transaction':
        return {
          title: 'حذف المعاملة',
          description: pendingConfirm.transaction.obligationId
            ? 'هذه المعاملة مرتبطة بسداد التزام دوري. عند حذفها سيتم تحديث حالة الالتزام واستعادة المبلغ لرصيدك.'
            : pendingConfirm.transaction.debtId
              ? 'هذه المعاملة مرتبطة بسجل دين/سلفة. عند حذفها سيتم تحديث المبلغ المتبقي تلقائياً.'
              : 'هل تريد حذف هذه المعاملة من سجل العمليات؟ سيتم تحديث الرصيد تلقائياً.',
          confirmLabel: 'حذف المعاملة',
          danger: true,
        };
      case 'delete-wallet':
        return {
          title: 'حذف المحفظة',
          description: `هل تريد حذف محفظة «${pendingConfirm.wallet.name}»؟`,
          confirmLabel: 'حذف المحفظة',
          danger: true,
        };
      case 'delete-debt':
        return {
          title: 'حذف الدين / السلفة',
          description: `هل تريد حذف سجل «${pendingConfirm.debt.personName}» نهائياً؟ ستظل معاملات التحصيل أو السداد السابقة في سجل المعاملات للحفاظ على دقة الرصيد.`,
          confirmLabel: 'حذف السجل',
          danger: true,
        };
      case 'reset-demo':
        return {
          title: 'استعادة البيانات التجريبية',
          description:
            'سيؤدي هذا إلى استبدال جميع المحافظ والمعاملات والالتزامات والديون الحالية ببيانات تجريبية عربية جديدة.',
          confirmLabel: 'استبدال البيانات',
          danger: true,
        };
      case 'clear-all':
        return {
          title: 'مسح جميع البيانات المحلية',
          description:
            'سيتم حذف جميع المعاملات والالتزامات والديون والمدفوعات من هذا الجهاز نهائياً مع الإبقاء على محفظة نقدية فارغة. يُنصح بتصدير نسخة احتياطية أولاً.',
          confirmLabel: 'مسح الكل',
          danger: true,
        };
    }
  })();

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onQuickAddTransaction={() => handleOpenQuickTx('expense')}
        pinEnabled={settings.pinEnabled}
        onLockNow={() => setIsLocked(true)}
        privacyMasked={masked}
        onTogglePrivacy={handleTogglePrivacy}
        reminderCount={reminderItems.length}
        onOpenReminders={() => setRemindersOpen(true)}
      >
        {activeTab === 'dashboard' && (
          <DashboardView
            monthKey={selectedMonth}
            onChangeMonth={setSelectedMonth}
            currency={settings.currency}
            masked={masked}
            currentBalance={currentBalance}
            walletSummaries={walletSummaries}
            stats={monthlyStats}
            trendPoints={trendPoints}
            obligationRows={monthlyRows}
            recentTransactions={transactions}
            onQuickAddTransaction={handleOpenQuickTx}
            onAddObligation={() => {
              setEditingObligation(null);
              setObModalOpen(true);
            }}
            onAddWallet={() => {
              setEditingWallet(null);
              setWalletModalOpen(true);
            }}
            onPayObligation={(row) => setPayingObligationRow(row)}
            onUnmarkPaid={(row) => void handleUnmarkPaid(row)}
            onRecordPayout={(row) => void handleRecordPayout(row)}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'obligations' && (
          <ObligationsView
            monthKey={selectedMonth}
            currency={settings.currency}
            masked={masked}
            obligations={obligations}
            payments={payments}
            transactions={transactions}
            monthlyRows={monthlyRows}
            onAdd={() => {
              setEditingObligation(null);
              setObModalOpen(true);
            }}
            onEdit={(ob) => {
              setEditingObligation(ob);
              setObModalOpen(true);
            }}
            onDelete={(obligation) => setPendingConfirm({ kind: 'delete-obligation', obligation })}
            onPayObligation={(row) => setPayingObligationRow(row)}
            onUnmarkPaid={(row) => void handleUnmarkPaid(row)}
            onRecordPayout={(row) => void handleRecordPayout(row)}
          />
        )}

        {activeTab === 'debts' && (
          <DebtsView
            currency={settings.currency}
            masked={masked}
            rows={debtRows}
            onAdd={() => {
              setEditingDebt(null);
              setDebtModalOpen(true);
            }}
            onEdit={(debt) => {
              setEditingDebt(debt);
              setDebtModalOpen(true);
            }}
            onDelete={(debt) => setPendingConfirm({ kind: 'delete-debt', debt })}
            onSettle={(row) => setSettlingDebtRow(row)}
          />
        )}

        {activeTab === 'transactions' && (
          <TransactionsView
            monthKey={selectedMonth}
            onChangeMonth={setSelectedMonth}
            currency={settings.currency}
            masked={masked}
            wallets={wallets}
            transactions={transactions}
            onAdd={handleOpenQuickTx}
            onEdit={handleEditTransaction}
            onDelete={(transaction) =>
              setPendingConfirm({ kind: 'delete-transaction', transaction })
            }
          />
        )}

        {activeTab === 'summary' && (
          <MonthlySummaryView
            monthKey={selectedMonth}
            onChangeMonth={setSelectedMonth}
            currency={settings.currency}
            masked={masked}
            stats={monthlyStats}
            rows={monthlyRows}
            forecastPoints={forecastPoints}
            onPayObligation={(row) => setPayingObligationRow(row)}
            onUnmarkPaid={(row) => void handleUnmarkPaid(row)}
            onRecordPayout={(row) => void handleRecordPayout(row)}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            walletSummaries={walletSummaries}
            masked={masked}
            onUpdateSettings={handleUpdateSettings}
            onAddWallet={() => {
              setEditingWallet(null);
              setWalletModalOpen(true);
            }}
            onEditWallet={(wallet) => {
              setEditingWallet(wallet);
              setWalletModalOpen(true);
            }}
            onDeleteWallet={(wallet) => setPendingConfirm({ kind: 'delete-wallet', wallet })}
            onAddCustomCategory={handleAddCustomCategory}
            onRemoveCustomCategory={handleRemoveCustomCategory}
            onLockNow={() => setIsLocked(true)}
            onOpenExportBackup={() => setExportBackupOpen(true)}
            onImportBackupFile={handleImportBackupFile}
            onRequestResetDemo={() => setPendingConfirm({ kind: 'reset-demo' })}
            onRequestClearAll={() => setPendingConfirm({ kind: 'clear-all' })}
          />
        )}
      </AppShell>

      <TransactionModal
        open={txModalOpen}
        editing={editingTransaction}
        defaultType={txModalDefaultType}
        wallets={wallets}
        customIncomeCategories={settings.customIncomeCategories}
        customExpenseCategories={settings.customExpenseCategories}
        onAddCustomCategory={handleAddCustomCategory}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTransaction(null);
        }}
        onSave={handleSaveTransaction}
      />

      <ObligationModal
        open={obModalOpen}
        editing={editingObligation}
        onClose={() => {
          setObModalOpen(false);
          setEditingObligation(null);
        }}
        onSave={handleSaveObligation}
      />

      <PayObligationModal
        open={Boolean(payingObligationRow)}
        row={payingObligationRow}
        currency={settings.currency}
        wallets={wallets}
        onClose={() => setPayingObligationRow(null)}
        onConfirm={handlePayObligationConfirm}
      />

      <WalletModal
        open={walletModalOpen}
        editing={editingWallet}
        onClose={() => {
          setWalletModalOpen(false);
          setEditingWallet(null);
        }}
        onSave={handleSaveWallet}
      />

      <DebtModal
        open={debtModalOpen}
        editing={editingDebt}
        onClose={() => {
          setDebtModalOpen(false);
          setEditingDebt(null);
        }}
        onSave={handleSaveDebt}
      />

      <SettleDebtModal
        open={Boolean(settlingDebtRow)}
        row={settlingDebtRow}
        currency={settings.currency}
        wallets={wallets}
        onClose={() => setSettlingDebtRow(null)}
        onConfirm={handleSettleDebtConfirm}
      />

      <ReminderCenterModal
        open={remindersOpen}
        items={reminderItems}
        currency={settings.currency}
        masked={masked}
        onClose={() => setRemindersOpen(false)}
        onPayObligation={(row) => setPayingObligationRow(row)}
        onRecordPayout={(row) => void handleRecordPayout(row)}
        onSettleDebt={(row) => setSettlingDebtRow(row)}
      />

      <ExportBackupModal
        open={exportBackupOpen}
        onClose={() => setExportBackupOpen(false)}
        onExportPlain={handleExportPlainBackup}
        onExportEncrypted={handleExportEncryptedBackup}
      />

      <DecryptPromptModal
        open={Boolean(pendingEncryptedEnvelope)}
        onCancel={() => setPendingEncryptedEnvelope(null)}
        onDecrypt={handleDecryptBackup}
      />

      <ConfirmDialog
        open={Boolean(confirmDialogProps)}
        title={confirmDialogProps?.title ?? ''}
        description={confirmDialogProps?.description ?? ''}
        confirmLabel={confirmDialogProps?.confirmLabel ?? 'تأكيد'}
        danger={confirmDialogProps?.danger}
        onConfirm={() => void executeConfirm()}
        onCancel={() => setPendingConfirm(null)}
      />

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#111D18] px-4 py-2.5 text-sm font-medium text-white shadow-lg lg:bottom-6 dark:bg-[#ECF3F0] dark:text-[#111D18] whitespace-nowrap"
        >
          {notice}
        </div>
      )}
    </>
  );
}
