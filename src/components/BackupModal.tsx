import React, { useState } from 'react';
import { Lock, X } from 'lucide-react';

interface ExportBackupModalProps {
  open: boolean;
  onClose: () => void;
  onExportPlain: () => void;
  onExportEncrypted: (passphrase: string) => Promise<void>;
}

export const ExportBackupModal: React.FC<ExportBackupModalProps> = ({
  open,
  onClose,
  onExportPlain,
  onExportEncrypted,
}) => {
  const [encrypted, setEncrypted] = useState(true);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!encrypted) {
      onExportPlain();
      onClose();
      return;
    }
    if (password.length < 4) {
      setError('كلمة مرور التشفير يجب أن لا تقل عن 4 أحرف أو أرقام.');
      return;
    }
    if (password !== confirm) {
      setError('تأكيد كلمة المرور غير متطابق.');
      return;
    }
    setBusy(true);
    try {
      await onExportEncrypted(password);
      setPassword('');
      setConfirm('');
      onClose();
    } catch {
      setError('حدث خطأ أثناء تشفير النسخة الاحتياطية.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="تصدير نسخة احتياطية"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E3E9E6] bg-white p-6 dark:border-[#24322D] dark:bg-[#151F1C]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
            تصدير نسخة احتياطية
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
              onClick={() => setEncrypted(true)}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
                encrypted
                  ? 'bg-white text-[#0D6B58] shadow-sm dark:bg-[#1D2B26] dark:text-[#2EB094]'
                  : 'text-[#55645E] dark:text-[#93A69F]'
              }`}
            >
              مشفّر بكلمة مرور
            </button>
            <button
              type="button"
              onClick={() => setEncrypted(false)}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors ${
                !encrypted
                  ? 'bg-white text-[#111D18] shadow-sm dark:bg-[#1D2B26] dark:text-[#ECF3F0]'
                  : 'text-[#55645E] dark:text-[#93A69F]'
              }`}
            >
              ملف JSON عادي
            </button>
          </div>

          {encrypted ? (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-[#55645E] dark:text-[#93A69F]">
                يُشفَّر الملف محلياً بتقنية AES-256 قبل حفظه على جهازك. احتفظ بكلمة المرور لأنك ستحتاجها عند الاستعادة.
              </p>
              <div>
                <label htmlFor="exp-pass" className="mb-1 block text-xs font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                  كلمة مرور التشفير
                </label>
                <input
                  id="exp-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
                />
              </div>
              <div>
                <label htmlFor="exp-confirm" className="mb-1 block text-xs font-semibold text-[#2E3D37] dark:text-[#CBD7D2]">
                  تأكيد كلمة المرور
                </label>
                <input
                  id="exp-confirm"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
                />
              </div>
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-[#55645E] dark:text-[#93A69F]">
              سيتم تنزيل نسخة JSON غير مشفّرة. يُفضَّل حفظها في مكان خاص على جهازك أو استخدام الخيار المشفّر.
            </p>
          )}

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
              disabled={busy}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0D6B58] px-5 text-sm font-semibold text-white disabled:opacity-60 dark:bg-[#2EB094] dark:text-[#0B1714]"
            >
              {encrypted && <Lock className="h-4 w-4" />}
              <span>{busy ? 'جارٍ التشفير...' : 'تنزيل النسخة'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface DecryptPromptModalProps {
  open: boolean;
  onCancel: () => void;
  onDecrypt: (passphrase: string) => Promise<boolean>;
}

export const DecryptPromptModal: React.FC<DecryptPromptModalProps> = ({
  open,
  onCancel,
  onDecrypt,
}) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError('أدخل كلمة المرور لفك تشفير الملف.');
      return;
    }
    setBusy(true);
    setError(null);
    const ok = await onDecrypt(password);
    setBusy(false);
    if (!ok) {
      setError('كلمة المرور غير صحيحة أو الملف تالف.');
    } else {
      setPassword('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="فك تشفير النسخة الاحتياطية"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#E3E9E6] bg-white p-6 dark:border-[#24322D] dark:bg-[#151F1C]">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
            ملف مشفّر
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="إغلاق"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#55645E] hover:bg-[#F0F4F2] dark:text-[#93A69F]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mb-4 text-sm text-[#55645E] dark:text-[#93A69F]">
          أدخل كلمة المرور المستخدمة عند تصدير هذه النسخة الاحتياطية.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="كلمة المرور"
            aria-label="كلمة مرور فك التشفير"
            autoFocus
            className="min-h-[44px] w-full rounded-xl border border-[#DCE3E0] bg-white px-3.5 text-sm outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0]"
          />
          {error && (
            <p className="text-sm font-medium text-[#B91C1C] dark:text-[#F87171]" role="alert">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] rounded-xl border border-[#E3E9E6] px-4 text-sm font-semibold dark:border-[#24322D]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] rounded-xl bg-[#0D6B58] px-5 text-sm font-semibold text-white disabled:opacity-60 dark:bg-[#2EB094] dark:text-[#0B1714]"
            >
              {busy ? 'جارٍ الفك...' : 'استعادة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
