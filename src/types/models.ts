export type TransactionType = 'income' | 'expense' | 'transfer';

export type ObligationType = 'jamiyya' | 'installment' | 'bill';

export type WalletType = 'cash' | 'bank' | 'ewallet' | 'other';

export type DebtDirection = 'lent' | 'borrowed';

export type CurrencyCode = 'EGP' | 'SAR' | 'AED' | 'KWD' | 'JOD' | 'USD' | 'EUR';

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  initialBalance: number;
  createdAt: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  notes: string;
  walletId?: string; // source wallet for expense/transfer, destination for income
  toWalletId?: string; // destination wallet for transfer only
  obligationId?: string;
  obligationMonth?: string; // YYYY-MM
  obligationPaymentId?: string;
  debtId?: string;
  debtPaymentId?: string;
  isPayout?: boolean;
  createdAt: string;
}

export interface Obligation {
  id: string;
  name: string;
  type: ObligationType;
  amount: number;
  recipient: string;
  dueDay: number; // 1..31
  totalMonths: number | null; // null for ongoing bills
  initialPaidMonths: number; // months already paid before tracking payments
  startMonth: string; // YYYY-MM
  payoutMonth: string | null; // YYYY-MM (for jamiyya only)
  payoutAmount?: number | null; // defaults to totalMonths * amount
  notes: string;
  createdAt: string;
}

export interface ObligationPayment {
  id: string;
  obligationId: string;
  monthKey: string; // YYYY-MM
  transactionId: string;
  amount: number;
  paidAt: string; // YYYY-MM-DD
  walletId?: string;
}

export interface DebtRecord {
  id: string;
  direction: DebtDirection; // lent = money owed to me, borrowed = money I owe
  personName: string;
  totalAmount: number;
  initialPaidAmount: number; // already settled prior to tracking here
  dueDate: string | null; // YYYY-MM-DD
  notes: string;
  createdAt: string;
}

export interface DebtPayment {
  id: string;
  debtId: string;
  amount: number;
  paidAt: string; // YYYY-MM-DD
  walletId?: string;
  transactionId: string;
  notes: string;
}

export type AutoLockMinutes = 0 | 1 | 2 | 5 | 15;

export interface AppSettings {
  id: 'main';
  currency: CurrencyCode;
  openingBalance: number; // legacy fallback migrated to primary wallet in v2
  theme: 'light' | 'dark';
  privacyMasked: boolean;
  autoLockMinutes: AutoLockMinutes;
  customIncomeCategories: string[];
  customExpenseCategories: string[];
  pinEnabled: boolean;
  pinHash: string | null;
  pinSalt: string | null;
  biometricEnabled: boolean;
  biometricCredentialId: string | null;
  seeded: boolean;
  migratedV2: boolean;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  settings: Partial<AppSettings>;
  wallets: Wallet[];
  transactions: Transaction[];
  obligations: Obligation[];
  obligationPayments: ObligationPayment[];
  debts: DebtRecord[];
  debtPayments: DebtPayment[];
}

export interface EncryptedBackupEnvelope {
  encrypted: true;
  version: number;
  algorithm: 'AES-GCM';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
  exportedAt: string;
}

export type ActiveTab =
  | 'dashboard'
  | 'obligations'
  | 'debts'
  | 'transactions'
  | 'summary'
  | 'settings';

export const CURRENCY_META: Record<CurrencyCode, { symbol: string; label: string }> = {
  EGP: { symbol: 'ج.م', label: 'جنيه مصري (ج.م)' },
  SAR: { symbol: 'ر.س', label: 'ريال سعودي (ر.س)' },
  AED: { symbol: 'د.إ', label: 'درهم إماراتي (د.إ)' },
  KWD: { symbol: 'د.ك', label: 'دينار كويتي (د.ك)' },
  JOD: { symbol: 'د.أ', label: 'دينار أردني (د.أ)' },
  USD: { symbol: '$', label: 'دولار أمريكي ($)' },
  EUR: { symbol: '€', label: 'يورو (€)' },
};

export const OBLIGATION_TYPE_LABELS: Record<ObligationType, string> = {
  jamiyya: 'جمعية',
  installment: 'قسط',
  bill: 'فاتورة',
};

export const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  cash: 'نقدي (كاش)',
  bank: 'حساب بنكي',
  ewallet: 'محفظة إلكترونية',
  other: 'أخرى',
};

export const DEBT_DIRECTION_LABELS: Record<DebtDirection, string> = {
  lent: 'لي عند الغير',
  borrowed: 'عليّ للغير',
};

export const INCOME_CATEGORIES = [
  'راتب شهري',
  'عمل حر',
  'استلام جمعية',
  'استرداد سلفة',
  'أرباح ومكافآت',
  'تحويل وارد',
  'دخل آخر',
] as const;

export const EXPENSE_CATEGORIES = [
  'جمعيات',
  'أقساط',
  'فواتير وخدمات',
  'سداد دين',
  'طعام ومشروبات',
  'مواصلات ووقود',
  'منزل ومشتريات',
  'صحة وعلاج',
  'تعليم',
  'تسوق شخصي',
  'ترفيه',
  'مصروف آخر',
] as const;

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'main',
  currency: 'EGP',
  openingBalance: 0,
  theme: 'light',
  privacyMasked: false,
  autoLockMinutes: 0,
  customIncomeCategories: [],
  customExpenseCategories: [],
  pinEnabled: false,
  pinHash: null,
  pinSalt: null,
  biometricEnabled: false,
  biometricCredentialId: null,
  seeded: false,
  migratedV2: false,
};
