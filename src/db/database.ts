import type {
  AppSettings,
  BackupPayload,
  DebtPayment,
  DebtRecord,
  Obligation,
  ObligationPayment,
  Transaction,
  Wallet,
} from '../types/models';
import { DEFAULT_SETTINGS } from '../types/models';
import { getObligationCategory, getTodayISO, roundMoney } from '../utils/finance';
import { createSeedData } from './seed';

const DB_NAME = 'daftar_offline_db';
const DB_VERSION = 2;

export const STORE_TRANSACTIONS = 'transactions';
export const STORE_OBLIGATIONS = 'obligations';
export const STORE_PAYMENTS = 'obligation_payments';
export const STORE_SETTINGS = 'settings';
export const STORE_WALLETS = 'wallets';
export const STORE_DEBTS = 'debts';
export const STORE_DEBT_PAYMENTS = 'debt_payments';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_TRANSACTIONS)) {
        const txStore = db.createObjectStore(STORE_TRANSACTIONS, { keyPath: 'id' });
        txStore.createIndex('date', 'date', { unique: false });
        txStore.createIndex('obligationId', 'obligationId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_OBLIGATIONS)) {
        db.createObjectStore(STORE_OBLIGATIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PAYMENTS)) {
        const payStore = db.createObjectStore(STORE_PAYMENTS, { keyPath: 'id' });
        payStore.createIndex('obligationId', 'obligationId', { unique: false });
        payStore.createIndex('monthKey', 'monthKey', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_WALLETS)) {
        db.createObjectStore(STORE_WALLETS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_DEBTS)) {
        db.createObjectStore(STORE_DEBTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_DEBT_PAYMENTS)) {
        const dpStore = db.createObjectStore(STORE_DEBT_PAYMENTS, { keyPath: 'id' });
        dpStore.createIndex('debtId', 'debtId', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('تعذر فتح قاعدة البيانات المحلية'));
    };
  });

  return dbPromise;
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txComplete(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('تم إلغاء عملية قاعدة البيانات'));
  });
}

export interface LoadedDatabase {
  settings: AppSettings;
  wallets: Wallet[];
  transactions: Transaction[];
  obligations: Obligation[];
  payments: ObligationPayment[];
  debts: DebtRecord[];
  debtPayments: DebtPayment[];
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function sortTxDesc(a: Transaction, b: Transaction): number {
  if (a.date !== b.date) return b.date.localeCompare(a.date);
  return b.createdAt.localeCompare(a.createdAt);
}

export async function loadAllData(): Promise<LoadedDatabase> {
  const db = await openDB();
  const tx = db.transaction(
    [
      STORE_SETTINGS,
      STORE_WALLETS,
      STORE_TRANSACTIONS,
      STORE_OBLIGATIONS,
      STORE_PAYMENTS,
      STORE_DEBTS,
      STORE_DEBT_PAYMENTS,
    ],
    'readonly',
  );

  const [rawSettings, wallets, transactions, obligations, payments, debts, debtPayments] =
    await Promise.all([
      reqToPromise<AppSettings | undefined>(tx.objectStore(STORE_SETTINGS).get('main')),
      reqToPromise<Wallet[]>(tx.objectStore(STORE_WALLETS).getAll()),
      reqToPromise<Transaction[]>(tx.objectStore(STORE_TRANSACTIONS).getAll()),
      reqToPromise<Obligation[]>(tx.objectStore(STORE_OBLIGATIONS).getAll()),
      reqToPromise<ObligationPayment[]>(tx.objectStore(STORE_PAYMENTS).getAll()),
      reqToPromise<DebtRecord[]>(tx.objectStore(STORE_DEBTS).getAll()),
      reqToPromise<DebtPayment[]>(tx.objectStore(STORE_DEBT_PAYMENTS).getAll()),
    ]);

  if (!rawSettings) {
    const seed = createSeedData();
    const initialSettings: AppSettings = {
      ...DEFAULT_SETTINGS,
      openingBalance: seed.openingBalance,
      seeded: true,
      migratedV2: true,
    };
    await replaceAllData(
      initialSettings,
      seed.wallets,
      seed.transactions,
      seed.obligations,
      seed.payments,
      seed.debts,
      seed.debtPayments,
    );
    return {
      settings: initialSettings,
      wallets: seed.wallets,
      transactions: seed.transactions.sort(sortTxDesc),
      obligations: seed.obligations,
      payments: seed.payments,
      debts: seed.debts,
      debtPayments: seed.debtPayments,
    };
  }

  // Seamless v1 -> v2 migration without losing any existing user records
  const mergedSettings: AppSettings = { ...DEFAULT_SETTINGS, ...rawSettings };
  if (!mergedSettings.migratedV2 || wallets.length === 0) {
    const now = new Date().toISOString();
    const nextWallets: Wallet[] =
      wallets.length > 0
        ? wallets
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
              initialBalance: mergedSettings.openingBalance || 0,
              createdAt: now,
            },
            {
              id: 'w-ewallet-default',
              name: 'المحفظة الإلكترونية',
              type: 'ewallet',
              initialBalance: 0,
              createdAt: now,
            },
          ];

    const fallbackWalletId = nextWallets[1]?.id ?? nextWallets[0].id;
    const migratedTx = transactions.map((t) =>
      t.walletId ? t : { ...t, walletId: fallbackWalletId },
    );
    const migratedPay = payments.map((p) =>
      p.walletId ? p : { ...p, walletId: fallbackWalletId },
    );
    mergedSettings.migratedV2 = true;

    await replaceAllData(
      mergedSettings,
      nextWallets,
      migratedTx,
      obligations,
      migratedPay,
      debts,
      debtPayments,
    );

    return {
      settings: mergedSettings,
      wallets: nextWallets,
      transactions: migratedTx.sort(sortTxDesc),
      obligations,
      payments: migratedPay,
      debts,
      debtPayments,
    };
  }

  return {
    settings: mergedSettings,
    wallets,
    transactions: transactions.sort(sortTxDesc),
    obligations,
    payments,
    debts,
    debtPayments,
  };
}

export async function replaceAllData(
  settings: AppSettings,
  wallets: Wallet[],
  transactions: Transaction[],
  obligations: Obligation[],
  payments: ObligationPayment[],
  debts: DebtRecord[],
  debtPayments: DebtPayment[],
): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(
    [
      STORE_SETTINGS,
      STORE_WALLETS,
      STORE_TRANSACTIONS,
      STORE_OBLIGATIONS,
      STORE_PAYMENTS,
      STORE_DEBTS,
      STORE_DEBT_PAYMENTS,
    ],
    'readwrite',
  );
  tx.objectStore(STORE_SETTINGS).clear();
  tx.objectStore(STORE_WALLETS).clear();
  tx.objectStore(STORE_TRANSACTIONS).clear();
  tx.objectStore(STORE_OBLIGATIONS).clear();
  tx.objectStore(STORE_PAYMENTS).clear();
  tx.objectStore(STORE_DEBTS).clear();
  tx.objectStore(STORE_DEBT_PAYMENTS).clear();

  tx.objectStore(STORE_SETTINGS).put({ ...DEFAULT_SETTINGS, ...settings, id: 'main' });
  for (const w of wallets) tx.objectStore(STORE_WALLETS).put(w);
  for (const item of transactions) tx.objectStore(STORE_TRANSACTIONS).put(item);
  for (const item of obligations) tx.objectStore(STORE_OBLIGATIONS).put(item);
  for (const item of payments) tx.objectStore(STORE_PAYMENTS).put(item);
  for (const d of debts) tx.objectStore(STORE_DEBTS).put(d);
  for (const dp of debtPayments) tx.objectStore(STORE_DEBT_PAYMENTS).put(dp);

  await txComplete(tx);
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await openDB();
  const tx = db.transaction([STORE_SETTINGS], 'readwrite');
  tx.objectStore(STORE_SETTINGS).put({ ...settings, id: 'main' });
  await txComplete(tx);
}

export async function saveWallet(wallet: Wallet): Promise<void> {
  const db = await openDB();
  const tx = db.transaction([STORE_WALLETS], 'readwrite');
  tx.objectStore(STORE_WALLETS).put(wallet);
  await txComplete(tx);
}

export async function deleteWallet(walletId: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction([STORE_WALLETS], 'readwrite');
  tx.objectStore(STORE_WALLETS).delete(walletId);
  await txComplete(tx);
}

export async function saveTransaction(item: Transaction): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(
    [STORE_TRANSACTIONS, STORE_PAYMENTS, STORE_DEBT_PAYMENTS],
    'readwrite',
  );
  tx.objectStore(STORE_TRANSACTIONS).put(item);

  // Sync linked obligation payment if editing an obligation payment transaction
  if (item.obligationPaymentId) {
    const pStore = tx.objectStore(STORE_PAYMENTS);
    const existingPay = await reqToPromise<ObligationPayment | undefined>(
      pStore.get(item.obligationPaymentId),
    );
    if (existingPay) {
      pStore.put({
        ...existingPay,
        amount: item.amount,
        paidAt: item.date,
        walletId: item.walletId,
      });
    }
  }

  // Sync linked debt payment if editing a debt settlement transaction
  if (item.debtPaymentId) {
    const dpStore = tx.objectStore(STORE_DEBT_PAYMENTS);
    const existingDp = await reqToPromise<DebtPayment | undefined>(
      dpStore.get(item.debtPaymentId),
    );
    if (existingDp) {
      dpStore.put({
        ...existingDp,
        amount: item.amount,
        paidAt: item.date,
        walletId: item.walletId,
        notes: item.notes,
      });
    }
  }

  await txComplete(tx);
}

/**
 * Deletes a transaction and atomically unlinks/removes any associated obligation or debt payment.
 */
export async function deleteTransactionAtomic(transactionId: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(
    [STORE_TRANSACTIONS, STORE_PAYMENTS, STORE_DEBT_PAYMENTS],
    'readwrite',
  );
  const tStore = tx.objectStore(STORE_TRANSACTIONS);
  const pStore = tx.objectStore(STORE_PAYMENTS);
  const dpStore = tx.objectStore(STORE_DEBT_PAYMENTS);

  tStore.delete(transactionId);
  const [allPayments, allDebtPayments] = await Promise.all([
    reqToPromise<ObligationPayment[]>(pStore.getAll()),
    reqToPromise<DebtPayment[]>(dpStore.getAll()),
  ]);
  for (const p of allPayments) {
    if (p.transactionId === transactionId) pStore.delete(p.id);
  }
  for (const dp of allDebtPayments) {
    if (dp.transactionId === transactionId) dpStore.delete(dp.id);
  }
  await txComplete(tx);
}

export async function saveObligation(item: Obligation): Promise<void> {
  const db = await openDB();
  const tx = db.transaction([STORE_OBLIGATIONS], 'readwrite');
  tx.objectStore(STORE_OBLIGATIONS).put(item);
  await txComplete(tx);
}

export async function deleteObligationAtomic(obligationId: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction([STORE_OBLIGATIONS, STORE_PAYMENTS], 'readwrite');
  tx.objectStore(STORE_OBLIGATIONS).delete(obligationId);
  const pStore = tx.objectStore(STORE_PAYMENTS);
  const allPayments = await reqToPromise<ObligationPayment[]>(pStore.getAll());
  for (const p of allPayments) {
    if (p.obligationId === obligationId) pStore.delete(p.id);
  }
  await txComplete(tx);
}

/**
 * Records a full OR partial payment against an obligation for a given month atomically.
 */
export async function recordObligationPaymentAtomic(
  obligation: Obligation,
  monthKey: string,
  amount: number,
  walletId: string | undefined,
  paidDateISO: string = getTodayISO(),
  isPartialLabel: boolean = false,
): Promise<{ payment: ObligationPayment; transaction: Transaction }> {
  const cleanAmount = roundMoney(amount);
  const db = await openDB();
  const tx = db.transaction([STORE_TRANSACTIONS, STORE_PAYMENTS], 'readwrite');
  const tStore = tx.objectStore(STORE_TRANSACTIONS);
  const pStore = tx.objectStore(STORE_PAYMENTS);

  const transactionId = generateId('tx');
  const paymentId = generateId('pay');

  const transaction: Transaction = {
    id: transactionId,
    type: 'expense',
    amount: cleanAmount,
    category: getObligationCategory(obligation.type),
    date: paidDateISO,
    notes: isPartialLabel
      ? `سداد جزئي: ${obligation.name} (${obligation.recipient})`
      : `سداد ${obligation.name} (${obligation.recipient})`,
    walletId,
    obligationId: obligation.id,
    obligationMonth: monthKey,
    obligationPaymentId: paymentId,
    createdAt: new Date().toISOString(),
  };

  const payment: ObligationPayment = {
    id: paymentId,
    obligationId: obligation.id,
    monthKey,
    transactionId,
    amount: cleanAmount,
    paidAt: paidDateISO,
    walletId,
  };

  tStore.put(transaction);
  pStore.put(payment);
  await txComplete(tx);
  return { payment, transaction };
}

/**
 * Reverts ALL payments for an obligation in a specific month atomically.
 */
export async function unmarkObligationPaidAtomic(
  obligationId: string,
  monthKey: string,
): Promise<void> {
  const db = await openDB();
  const tx = db.transaction([STORE_TRANSACTIONS, STORE_PAYMENTS], 'readwrite');
  const tStore = tx.objectStore(STORE_TRANSACTIONS);
  const pStore = tx.objectStore(STORE_PAYMENTS);

  const allPayments = await reqToPromise<ObligationPayment[]>(pStore.getAll());
  const matches = allPayments.filter(
    (p) => p.obligationId === obligationId && p.monthKey === monthKey,
  );
  for (const m of matches) {
    pStore.delete(m.id);
    tStore.delete(m.transactionId);
  }
  await txComplete(tx);
}

export async function recordJamiyyaPayoutAtomic(
  obligation: Obligation,
  monthKey: string,
  payoutAmount: number,
  walletId: string | undefined,
  dateISO: string = getTodayISO(),
): Promise<Transaction> {
  const transaction: Transaction = {
    id: generateId('tx'),
    type: 'income',
    amount: roundMoney(payoutAmount),
    category: 'استلام جمعية',
    date: dateISO,
    notes: `استلام قبض ${obligation.name} (${obligation.recipient})`,
    walletId,
    obligationId: obligation.id,
    obligationMonth: monthKey,
    isPayout: true,
    createdAt: new Date().toISOString(),
  };
  await saveTransaction(transaction);
  return transaction;
}

export async function saveDebt(debt: DebtRecord): Promise<void> {
  const db = await openDB();
  const tx = db.transaction([STORE_DEBTS], 'readwrite');
  tx.objectStore(STORE_DEBTS).put(debt);
  await txComplete(tx);
}

export async function deleteDebtAtomic(debtId: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction([STORE_DEBTS, STORE_DEBT_PAYMENTS], 'readwrite');
  tx.objectStore(STORE_DEBTS).delete(debtId);
  const dpStore = tx.objectStore(STORE_DEBT_PAYMENTS);
  const all = await reqToPromise<DebtPayment[]>(dpStore.getAll());
  for (const p of all) {
    if (p.debtId === debtId) dpStore.delete(p.id);
  }
  await txComplete(tx);
}

export async function recordDebtPaymentAtomic(
  debt: DebtRecord,
  amount: number,
  walletId: string | undefined,
  paidDateISO: string = getTodayISO(),
  notes: string = '',
): Promise<{ debtPayment: DebtPayment; transaction: Transaction }> {
  const cleanAmount = roundMoney(amount);
  const db = await openDB();
  const tx = db.transaction([STORE_TRANSACTIONS, STORE_DEBT_PAYMENTS], 'readwrite');

  const transactionId = generateId('tx');
  const debtPaymentId = generateId('dp');

  const isLent = debt.direction === 'lent';
  const transaction: Transaction = {
    id: transactionId,
    type: isLent ? 'income' : 'expense',
    amount: cleanAmount,
    category: isLent ? 'استرداد سلفة' : 'سداد دين',
    date: paidDateISO,
    notes: notes.trim()
      ? notes.trim()
      : isLent
        ? `تحصيل سلفة من ${debt.personName}`
        : `سداد دين إلى ${debt.personName}`,
    walletId,
    debtId: debt.id,
    debtPaymentId,
    createdAt: new Date().toISOString(),
  };

  const debtPayment: DebtPayment = {
    id: debtPaymentId,
    debtId: debt.id,
    amount: cleanAmount,
    paidAt: paidDateISO,
    walletId,
    transactionId,
    notes: transaction.notes,
  };

  tx.objectStore(STORE_TRANSACTIONS).put(transaction);
  tx.objectStore(STORE_DEBT_PAYMENTS).put(debtPayment);
  await txComplete(tx);

  return { debtPayment, transaction };
}

export function buildBackupPayload(data: LoadedDatabase): BackupPayload {
  const { pinHash: _pinHash, pinSalt: _pinSalt, biometricCredentialId: _bio, ...safeSettings } =
    data.settings;
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    settings: {
      ...safeSettings,
      pinEnabled: false,
      biometricEnabled: false,
    },
    wallets: data.wallets,
    transactions: data.transactions,
    obligations: data.obligations,
    obligationPayments: data.payments,
    debts: data.debts,
    debtPayments: data.debtPayments,
  };
}

export function validateBackupPayload(raw: unknown): BackupPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<BackupPayload>;
  if (!Array.isArray(obj.transactions) || !Array.isArray(obj.obligations)) return null;
  return {
    version: typeof obj.version === 'number' ? obj.version : 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    settings: obj.settings && typeof obj.settings === 'object' ? obj.settings : {},
    wallets: Array.isArray(obj.wallets) ? obj.wallets : [],
    transactions: obj.transactions,
    obligations: obj.obligations,
    obligationPayments: Array.isArray(obj.obligationPayments) ? obj.obligationPayments : [],
    debts: Array.isArray(obj.debts) ? obj.debts : [],
    debtPayments: Array.isArray(obj.debtPayments) ? obj.debtPayments : [],
  };
}
