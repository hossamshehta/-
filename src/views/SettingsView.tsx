import React, { useEffect, useRef, useState } from 'react';
import {
  Banknote,
  Download,
  Fingerprint,
  Landmark,
  Lock,
  Moon,
  Pencil,
  Plus,
  RotateCcw,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  Wallet as WalletIcon,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  AutoLockMinutes,
  CurrencyCode,
  Wallet,
  WalletType,
} from '../types/models';
import { CURRENCY_META, WALLET_TYPE_LABELS } from '../types/models';
import type { WalletBalanceSummary } from '../utils/finance';
import { displayCurrency } from '../utils/finance';
import {
  generateSalt,
  hashPin,
  isBiometricSupported,
  registerBiometricCredential,
} from '../utils/security';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  walletSummaries: WalletBalanceSummary[];
  masked: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  onAddWallet: () => void;
  onEditWallet: (wallet: Wallet) => void;
  onDeleteWallet: (wallet: Wallet) => void;
  onAddCustomCategory: (type: 'income' | 'expense', name: string) => Promise<void>;
  onRemoveCustomCategory: (type: 'income' | 'expense', name: string) => Promise<void>;
  onLockNow: () => void;
  onOpenExportBackup: () => void;
  onImportBackupFile: (file: File) => Promise<void>;
  onRequestResetDemo: () => void;
  onRequestClearAll: () => void;
}

function getWalletIcon(type: WalletType) {
  switch (type) {
    case 'cash':
      return Banknote;
    case 'bank':
      return Landmark;
    case 'ewallet':
      return Smartphone;
    default:
      return WalletIcon;
  }
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  walletSummaries,
  masked,
  onUpdateSettings,
  onAddWallet,
  onEditWallet,
  onDeleteWallet,
  onAddCustomCategory,
  onRemoveCustomCategory,
  onLockNow,
  onOpenExportBackup,
  onImportBackupFile,
  onRequestResetDemo,
  onRequestClearAll,
}) => {
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinMessage, setPinMessage] = useState<string | null>(null);

  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioMessage, setBioMessage] = useState<string | null>(null);

  const [catType, setCatType] = useState<'expense' | 'income'>('expense');
  const [catInput, setCatInput] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    isBiometricSupported().then((ok) => {
      if (active) setBioAvailable(ok);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setPinMessage(null);
    if (!/^\d{4,6}$/.test(newPin)) {
      setPinError('يجب أن يتكون الرمز السري من 4 إلى 6 أرقام فقط.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('تأكيد الرمز السري غير متطابق.');
      return;
    }
    const salt = generateSalt();
    const pinHash = await hashPin(newPin, salt);
    await onUpdateSettings({ pinEnabled: true, pinSalt: salt, pinHash });
    setNewPin('');
    setConfirmPin('');
    setPinMessage('تم تفعيل قفل التطبيق بنجاح.');
  };

  const handleDisablePin = async () => {
    await onUpdateSettings({
      pinEnabled: false,
      pinSalt: null,
      pinHash: null,
      biometricEnabled: false,
      biometricCredentialId: null,
    });
    setPinMessage('تم إلغاء قفل التطبيق.');
  };

  const handleToggleBiometric = async () => {
    setBioMessage(null);
    if (!settings.pinEnabled) {
      setBioMessage('فعّل الرمز السري أولاً قبل تفعيل البصمة.');
      return;
    }
    if (settings.biometricEnabled) {
      await onUpdateSettings({ biometricEnabled: false, biometricCredentialId: null });
      setBioMessage('تم إيقاف الفتح بالبصمة.');
      return;
    }
    try {
      const credId = await registerBiometricCredential();
      if (!credId) {
        setBioMessage('لم يتم تسجيل البصمة، حاول مرة أخرى.');
        return;
      }
      await onUpdateSettings({ biometricEnabled: true, biometricCredentialId: credId });
      setBioMessage('تم تفعيل الفتح ببصمة الجهاز.');
    } catch {
      setBioMessage('متصفحك أو جهازك لا يدعم تسجيل البصمة حالياً، يمكنك الاعتماد على الرمز السري.');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catInput.trim();
    if (!trimmed) return;
    await onAddCustomCategory(catType, trimmed);
    setCatInput('');
  };

  const activeCustomCategories =
    catType === 'income' ? settings.customIncomeCategories : settings.customExpenseCategories;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111D18] dark:text-[#ECF3F0]">
          الإعدادات والأمان
        </h1>
        <p className="mt-1 text-sm text-[#55645E] dark:text-[#93A69F]">
          إدارة المحافظ، الفئات المخصصة، قفل الخصوصية المحلي، والنسخ الاحتياطي المشفّر أوفلاين
        </p>
      </div>

      {/* Wallets Management */}
      <section className="rounded-2xl border border-[#E3E9E6] bg-white p-6 dark:border-[#24322D] dark:bg-[#151F1C]">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
              إدارة المحافظ والحسابات
            </h2>
            <p className="mt-0.5 text-xs text-[#64756E] dark:text-[#869A93]">
              إجمالي رصيدك يُحسب تلقائياً من مجموع الأرصدة الافتتاحية ومعاملات كل محفظة
            </p>
          </div>
          <button
            type="button"
            onClick={onAddWallet}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#0D6B58] px-4 text-sm font-semibold text-white hover:bg-[#095445] dark:bg-[#2EB094] dark:text-[#0B1714] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة محفظة</span>
          </button>
        </div>

        <div className="divide-y divide-[#EDF2F0] dark:divide-[#202E29]">
          {walletSummaries.map(({ wallet, balance, transactionCount }) => {
            const Icon = getWalletIcon(wallet.type);
            const canDelete = walletSummaries.length > 1 && transactionCount === 0;
            return (
              <div
                key={wallet.id}
                className="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDF3F0] text-[#0D6B58] dark:bg-[#1C2A25] dark:text-[#2EB094]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#111D18] dark:text-[#ECF3F0]">
                      {wallet.name}
                    </p>
                    <p className="text-xs text-[#64756E] dark:text-[#869A93]">
                      {WALLET_TYPE_LABELS[wallet.type]}
                      <span aria-hidden="true"> · </span>
                      <span>
                        {transactionCount === 0
                          ? 'لا توجد معاملات'
                          : transactionCount === 1
                            ? 'معاملة واحدة'
                            : transactionCount === 2
                              ? 'معاملتان'
                              : transactionCount <= 10
                                ? `${transactionCount} معاملات`
                                : `${transactionCount} معاملة`}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span
                    className={`text-sm font-bold tabular-nums whitespace-nowrap ${
                      balance < 0
                        ? 'text-[#B91C1C] dark:text-[#F87171]'
                        : 'text-[#111D18] dark:text-[#ECF3F0]'
                    }`}
                  >
                    {displayCurrency(balance, settings.currency, masked)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditWallet(wallet)}
                      aria-label={`تعديل محفظة ${wallet.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-[#55645E] hover:bg-[#F0F4F2] dark:text-[#93A69F] dark:hover:bg-[#1D2B26]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={!canDelete}
                      title={
                        walletSummaries.length <= 1
                          ? 'يجب الإبقاء على محفظة واحدة على الأقل'
                          : transactionCount > 0
                            ? 'لا يمكن حذف محفظة مرتبطة بمعاملات حالية'
                            : 'حذف المحفظة'
                      }
                      onClick={() => onDeleteWallet(wallet)}
                      aria-label={`حذف محفظة ${wallet.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-[#55645E] hover:bg-[#FEE2E2] hover:text-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-35 dark:text-[#93A69F] dark:hover:bg-[#3A1E1E] dark:hover:text-[#F87171]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Preferences & Custom Categories */}
        <section className="space-y-5 rounded-2xl border border-[#E3E9E6] bg-white p-6 dark:border-[#24322D] dark:bg-[#151F1C]">
          <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">تفضيلات الحساب</h2>

          <div>
            <label
              htmlFor="pref-currency"
              className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]"
            >
              العملة الأساسية
            </label>
            <select
              id="pref-currency"
              value={settings.currency}
              onChange={(e) => {
                void onUpdateSettings({ currency: e.target.value as CurrencyCode });
              }}
              className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm text-[#111D18] outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
            >
              {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {CURRENCY_META[code].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
              مظهر الواجهة
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void onUpdateSettings({ theme: 'light' })}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors ${
                  settings.theme === 'light'
                    ? 'border-[#0D6B58] bg-[#E9F3F0] text-[#0D6B58]'
                    : 'border-[#DCE3E0] bg-white text-[#55645E] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#93A69F]'
                }`}
              >
                <Sun className="h-4 w-4" />
                <span>فاتح</span>
              </button>
              <button
                type="button"
                onClick={() => void onUpdateSettings({ theme: 'dark' })}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors ${
                  settings.theme === 'dark'
                    ? 'border-[#2EB094] bg-[#1D2B26] text-[#2EB094]'
                    : 'border-[#DCE3E0] bg-white text-[#55645E] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#93A69F]'
                }`}
              >
                <Moon className="h-4 w-4" />
                <span>داكن</span>
              </button>
            </div>
          </div>

          {/* Custom Categories Management */}
          <div className="space-y-3 border-t border-[#EDF2F0] pt-4 dark:border-[#202E29]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#111D18] dark:text-[#ECF3F0]">
                الفئات المخصصة
              </h3>
              <div className="inline-flex rounded-lg bg-[#F1F5F3] p-0.5 dark:bg-[#0E1513]">
                <button
                  type="button"
                  onClick={() => setCatType('expense')}
                  className={`min-h-[32px] rounded-md px-2.5 text-xs font-semibold transition-colors ${
                    catType === 'expense'
                      ? 'bg-white text-[#B91C1C] shadow-sm dark:bg-[#1D2B26] dark:text-[#F87171]'
                      : 'text-[#55645E] dark:text-[#93A69F]'
                  }`}
                >
                  مصروفات
                </button>
                <button
                  type="button"
                  onClick={() => setCatType('income')}
                  className={`min-h-[32px] rounded-md px-2.5 text-xs font-semibold transition-colors ${
                    catType === 'income'
                      ? 'bg-white text-[#0D6B58] shadow-sm dark:bg-[#1D2B26] dark:text-[#2EB094]'
                      : 'text-[#55645E] dark:text-[#93A69F]'
                  }`}
                >
                  دخل
                </button>
              </div>
            </div>

            <form onSubmit={(e) => void handleCreateCategory(e)} className="flex gap-2">
              <input
                type="text"
                value={catInput}
                onChange={(e) => setCatInput(e.target.value)}
                placeholder={
                  catType === 'income' ? 'مثال: عائد استثمار...' : 'مثال: اشتراكات رقمية...'
                }
                aria-label="إضافة فئة مخصصة"
                className="min-h-[42px] flex-1 rounded-xl border border-[#DCE3E0] bg-white px-3 text-sm text-[#111D18] outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
              />
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-[#0D6B58] px-4 text-xs font-semibold text-white hover:bg-[#095445] dark:bg-[#2EB094] dark:text-[#0B1714] whitespace-nowrap shrink-0"
              >
                إضافة
              </button>
            </form>

            {activeCustomCategories.length === 0 ? (
              <p className="text-xs text-[#64756E] dark:text-[#869A93]">
                لا توجد فئات مخصصة مضافة بعد لهذا النوع.
              </p>
            ) : (
              <div className="divide-y divide-[#EDF2F0] rounded-xl border border-[#E3E9E6] dark:divide-[#202E29] dark:border-[#24322D]">
                {activeCustomCategories.map((cat) => (
                  <div
                    key={cat}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                  >
                    <span className="font-medium text-[#111D18] dark:text-[#ECF3F0]">{cat}</span>
                    <button
                      type="button"
                      onClick={() => void onRemoveCustomCategory(catType, cat)}
                      aria-label={`حذف فئة ${cat}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64756E] hover:bg-[#FEE2E2] hover:text-[#B91C1C] dark:text-[#869A93] dark:hover:bg-[#3A1E1E] dark:hover:text-[#F87171]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Security & App Lock */}
        <section className="space-y-5 rounded-2xl border border-[#E3E9E6] bg-white p-6 dark:border-[#24322D] dark:bg-[#151F1C]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
              قفل التطبيق (الخصوصية المحلية)
            </h2>
            <span className="text-xs font-semibold text-[#55645E] dark:text-[#93A69F]">
              {settings.pinEnabled ? 'مفعّل' : 'غير مفعّل'}
            </span>
          </div>

          <form onSubmit={handleSavePin} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pin-new"
                  className="mb-1 block text-xs font-semibold text-[#4B5C55] dark:text-[#A4B5AF]"
                >
                  {settings.pinEnabled ? 'رمز سري جديد' : 'تعيين رمز سري (4–6 أرقام)'}
                </label>
                <input
                  id="pin-new"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••"
                  className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-center text-sm tracking-[0.3em] text-[#111D18] outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
                />
              </div>
              <div>
                <label
                  htmlFor="pin-confirm"
                  className="mb-1 block text-xs font-semibold text-[#4B5C55] dark:text-[#A4B5AF]"
                >
                  تأكيد الرمز السري
                </label>
                <input
                  id="pin-confirm"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••"
                  className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-center text-sm tracking-[0.3em] text-[#111D18] outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
                />
              </div>
            </div>

            {pinError && (
              <p className="text-xs font-medium text-[#B91C1C] dark:text-[#F87171]" role="alert">
                {pinError}
              </p>
            )}
            {pinMessage && (
              <p className="text-xs font-medium text-[#0D6B58] dark:text-[#2EB094]">
                {pinMessage}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0D6B58] px-4 text-sm font-semibold text-white hover:bg-[#095445] dark:bg-[#2EB094] dark:text-[#0B1714] whitespace-nowrap shrink-0"
              >
                <Lock className="h-4 w-4" />
                <span>{settings.pinEnabled ? 'تغيير الرمز' : 'تفعيل القفل'}</span>
              </button>
              {settings.pinEnabled && (
                <>
                  <button
                    type="button"
                    onClick={onLockNow}
                    className="min-h-[44px] rounded-xl border border-[#0D6B58] px-4 text-sm font-semibold text-[#0D6B58] hover:bg-[#E9F3F0] dark:border-[#2EB094] dark:text-[#2EB094] whitespace-nowrap shrink-0"
                  >
                    قفل التطبيق الآن
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDisablePin()}
                    className="min-h-[44px] rounded-xl border border-[#E3E9E6] px-4 text-sm font-semibold text-[#55645E] hover:bg-[#F3F6F4] dark:border-[#24322D] dark:text-[#93A69F] whitespace-nowrap shrink-0"
                  >
                    إلغاء القفل
                  </button>
                </>
              )}
            </div>
          </form>

          {/* Auto-Lock Timer */}
          <div className="border-t border-[#EDF2F0] pt-4 dark:border-[#202E29]">
            <label
              htmlFor="pref-autolock"
              className="mb-1.5 block text-sm font-semibold text-[#111D18] dark:text-[#ECF3F0]"
            >
              القفل التلقائي عند الخمول أو إغلاق التبويب
            </label>
            <select
              id="pref-autolock"
              value={String(settings.autoLockMinutes)}
              onChange={(e) => {
                const val = Number(e.target.value) as AutoLockMinutes;
                void onUpdateSettings({ autoLockMinutes: val });
              }}
              className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm text-[#111D18] outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
            >
              <option value="0">يدوي فقط (إيقاف القفل التلقائي)</option>
              <option value="1">بعد دقيقة واحدة</option>
              <option value="2">بعد دقيقتين</option>
              <option value="5">بعد 5 دقائق</option>
              <option value="15">بعد 15 دقيقة</option>
            </select>
            {!settings.pinEnabled && (
              <p className="mt-1.5 text-xs text-[#64756E] dark:text-[#869A93]">
                يعمل القفل التلقائي بمجرد تفعيل الرمز السري أعلاه.
              </p>
            )}
          </div>

          <div className="border-t border-[#EDF2F0] pt-4 dark:border-[#202E29]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#111D18] dark:text-[#ECF3F0]">
                  الفتح بالبصمة (WebAuthn)
                </p>
                <p className="text-xs text-[#64756E] dark:text-[#869A93]">
                  {bioAvailable
                    ? 'جهازك يدعم مصادقة البصمة أو قفل الشاشة.'
                    : 'غير مدعوم في هذا المتصفح حالياً — يظل الرمز السري متاحاً.'}
                </p>
              </div>
              {bioAvailable && (
                <button
                  type="button"
                  onClick={() => void handleToggleBiometric()}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E3E9E6] px-3.5 text-xs font-semibold text-[#111D18] hover:bg-[#F3F6F4] dark:border-[#24322D] dark:text-[#ECF3F0] whitespace-nowrap shrink-0"
                >
                  <Fingerprint className="h-4 w-4" />
                  <span>{settings.biometricEnabled ? 'إيقاف البصمة' : 'تفعيل البصمة'}</span>
                </button>
              )}
            </div>
            {bioMessage && (
              <p className="mt-2 text-xs font-medium text-[#55645E] dark:text-[#A4B5AF]">
                {bioMessage}
              </p>
            )}
          </div>
        </section>

        {/* Backup & Offline Data */}
        <section className="space-y-4 rounded-2xl border border-[#E3E9E6] bg-white p-6 dark:border-[#24322D] dark:bg-[#151F1C]">
          <div>
            <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
              النسخ الاحتياطي والبيانات المحلية
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#64756E] dark:text-[#869A93]">
              جميع البيانات مخزّنة محلياً داخل قاعدة بيانات IndexedDB على هذا الجهاز فقط دون أي سيرفر خارجي. يمكنك تصدير نسخة مشفّرة بكلمة مرور (AES-256).
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onOpenExportBackup}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E3E9E6] bg-white px-4 text-sm font-semibold text-[#111D18] hover:bg-[#F3F6F4] dark:border-[#24322D] dark:bg-[#0E1513] dark:text-[#ECF3F0] whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              <span>تصدير نسخة احتياطية</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void onImportBackupFile(file);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E3E9E6] bg-white px-4 text-sm font-semibold text-[#111D18] hover:bg-[#F3F6F4] dark:border-[#24322D] dark:bg-[#0E1513] dark:text-[#ECF3F0] whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4" />
              <span>استعادة نسخة</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2.5 border-t border-[#EDF2F0] pt-4 dark:border-[#202E29]">
            <button
              type="button"
              onClick={onRequestResetDemo}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E3E9E6] px-3.5 text-xs font-semibold text-[#55645E] hover:bg-[#F3F6F4] dark:border-[#24322D] dark:text-[#A4B5AF] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>استعادة بيانات تجريبية</span>
            </button>
            <button
              type="button"
              onClick={onRequestClearAll}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#F3CACA] px-3.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] dark:border-[#4B2323] dark:text-[#F87171] dark:hover:bg-[#3A1E1E] whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>مسح جميع البيانات</span>
            </button>
          </div>
        </section>

        {/* Standalone Offline Install */}
        <section className="space-y-4 rounded-2xl border border-[#E3E9E6] bg-white p-6 dark:border-[#24322D] dark:bg-[#151F1C]">
          <div>
            <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
              تثبيت التطبيق والعمل أوفلاين
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[#55645E] dark:text-[#93A69F]">
              يمكنك تثبيت «دفتر» على شاشة هاتفك الأندرويد أو آيفون ليفتح بملء الشاشة وبدون اتصال بالإنترنت تماماً.
            </p>
          </div>
          <div>
            <PWAInstallButton variant="banner" />
          </div>
        </section>
      </div>
    </div>
  );
};
