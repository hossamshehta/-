import React, { useState } from 'react';
import { Delete, Fingerprint, Lock } from 'lucide-react';
import { verifyBiometricCredential, verifyPin } from '../utils/security';

interface LockScreenProps {
  pinSalt: string;
  pinHash: string;
  biometricEnabled: boolean;
  biometricCredentialId: string | null;
  onUnlock: () => void;
}

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del'] as const;

export const LockScreen: React.FC<LockScreenProps> = ({
  pinSalt,
  pinHash,
  biometricEnabled,
  biometricCredentialId,
  onUnlock,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const attemptUnlock = async (candidate: string) => {
    setBusy(true);
    setError(null);
    try {
      const ok = await verifyPin(candidate, pinSalt, pinHash);
      if (ok) {
        setPin('');
        onUnlock();
      } else {
        setError('الرمز السري غير صحيح، حاول مرة أخرى.');
        setPin('');
      }
    } catch {
      setError('حدث خطأ أثناء التحقق من الرمز.');
    } finally {
      setBusy(false);
    }
  };

  const handleDigit = (digit: string) => {
    if (busy || pin.length >= 6) return;
    setError(null);
    setPin((prev) => prev + digit);
  };

  const handleDelete = () => {
    if (busy) return;
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleBiometric = async () => {
    if (!biometricCredentialId || busy) return;
    setBusy(true);
    setError(null);
    try {
      const ok = await verifyBiometricCredential(biometricCredentialId);
      if (ok) {
        onUnlock();
      } else {
        setError('لم تنجح المصادقة بالبصمة، استخدم الرمز السري.');
      }
    } catch {
      setError('تعذر تشغيل البصمة على هذا الجهاز، استخدم الرمز السري.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length < 4) {
      setError('أدخل الرمز السري المكوّن من 4 إلى 6 أرقام.');
      return;
    }
    void attemptUnlock(pin);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F8F7] px-4 py-8 dark:bg-[#0E1513]">
      <div className="w-full max-w-sm rounded-3xl border border-[#E3E9E6] bg-white p-7 text-center dark:border-[#24322D] dark:bg-[#151F1C]">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E9F3F0] text-[#0D6B58] dark:bg-[#1D2B26] dark:text-[#2EB094]">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-[#111D18] dark:text-[#ECF3F0]">دفتر الالتزامات</h1>
        <p className="mt-1.5 text-sm text-[#55645E] dark:text-[#93A69F]">
          أدخل الرمز السري للوصول إلى بياناتك المحفوظة محلياً
        </p>

        <form onSubmit={handleSubmit} className="mt-6">
          <div className="flex justify-center gap-2.5" dir="ltr" aria-label="حالة إدخال الرمز السري">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <span
                key={idx}
                className={`h-3.5 w-3.5 rounded-full transition-colors ${
                  idx < pin.length
                    ? 'bg-[#0D6B58] dark:bg-[#2EB094]'
                    : 'bg-[#DCE3E0] dark:bg-[#2A3B35]'
                } ${idx >= 4 && pin.length < 5 ? 'opacity-40' : ''}`}
              />
            ))}
          </div>

          <input
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/\D/g, '').slice(0, 6);
              setError(null);
              setPin(cleaned);
            }}
            aria-label="الرمز السري"
            placeholder="4 إلى 6 أرقام"
            className="mt-4 w-full rounded-xl border border-[#DCE3E0] bg-[#F6F8F7] px-4 py-2.5 text-center text-base font-semibold tracking-[0.35em] text-[#111D18] outline-none focus:border-[#0D6B58] dark:border-[#2A3B35] dark:bg-[#0E1513] dark:text-[#ECF3F0] dark:focus:border-[#2EB094]"
          />

          {error && (
            <p className="mt-3 text-sm font-medium text-[#B91C1C] dark:text-[#F87171]" role="alert">
              {error}
            </p>
          )}

          <div className="mt-5 grid grid-cols-3 gap-2.5" dir="ltr">
            {KEYPAD.map((key) => {
              if (key === 'bio') {
                return biometricEnabled && biometricCredentialId ? (
                  <button
                    key={key}
                    type="button"
                    onClick={() => void handleBiometric()}
                    aria-label="فتح بالبصمة"
                    className="flex min-h-[52px] items-center justify-center rounded-2xl border border-[#E3E9E6] bg-[#F6F8F7] text-[#0D6B58] transition-colors hover:bg-[#E9F3F0] dark:border-[#24322D] dark:bg-[#1D2B26] dark:text-[#2EB094]"
                  >
                    <Fingerprint className="h-5 w-5" />
                  </button>
                ) : (
                  <div key={key} aria-hidden="true" />
                );
              }
              if (key === 'del') {
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={handleDelete}
                    aria-label="حذف رقم"
                    className="flex min-h-[52px] items-center justify-center rounded-2xl border border-[#E3E9E6] bg-[#F6F8F7] text-[#44544E] transition-colors hover:bg-[#E9F0ED] dark:border-[#24322D] dark:bg-[#1D2B26] dark:text-[#A4B5AF]"
                  >
                    <Delete className="h-5 w-5" />
                  </button>
                );
              }
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleDigit(key)}
                  className="flex min-h-[52px] items-center justify-center rounded-2xl border border-[#E3E9E6] bg-white text-lg font-semibold text-[#111D18] tabular-nums transition-colors hover:bg-[#F0F4F2] active:scale-[0.98] dark:border-[#24322D] dark:bg-[#1B2723] dark:text-[#ECF3F0] dark:hover:bg-[#23332E]"
                >
                  {key}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="mt-5 min-h-[48px] w-full rounded-xl bg-[#0D6B58] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#095445] disabled:opacity-60 dark:bg-[#2EB094] dark:text-[#0B1714] dark:hover:bg-[#259B81]"
          >
            {busy ? 'جارٍ التحقق...' : 'فتح التطبيق'}
          </button>
        </form>
      </div>
    </div>
  );
};
