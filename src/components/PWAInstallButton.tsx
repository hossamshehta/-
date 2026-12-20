import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'inline' | 'banner' }> = ({
  variant = 'inline',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return (
      <span className="text-sm text-[#55645E] dark:text-[#93A69F]">
        التطبيق مثبت ويعمل بشكل مستقل أوفلاين.
      </span>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className={
          variant === 'banner'
            ? 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0D6B58] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#095445] dark:bg-[#2EB094] dark:text-[#0B1714] dark:hover:bg-[#259B81] whitespace-nowrap shrink-0'
            : 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#0D6B58] px-4 py-2 text-sm font-semibold text-[#0D6B58] transition-colors hover:bg-[#E9F3F0] dark:border-[#2EB094] dark:text-[#2EB094] dark:hover:bg-[#1D2B26] whitespace-nowrap shrink-0'
        }
      >
        <Download className="h-4 w-4" />
        تثبيت التطبيق على الجهاز
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E3E9E6] bg-white px-4 py-2 text-sm font-semibold text-[#111D18] transition-colors hover:bg-[#F0F4F2] dark:border-[#24322D] dark:bg-[#151F1C] dark:text-[#ECF3F0] dark:hover:bg-[#1D2B26] whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          خطوات التثبيت على iOS
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label="خطوات تثبيت التطبيق على آيفون وآيباد"
          >
            <div className="w-full max-w-sm rounded-2xl border border-[#E3E9E6] bg-white p-6 dark:border-[#24322D] dark:bg-[#151F1C]">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-bold text-[#111D18] dark:text-[#ECF3F0]">
                  التثبيت على iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="إغلاق"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-[#55645E] hover:bg-[#F0F4F2] dark:text-[#93A69F] dark:hover:bg-[#1D2B26]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="space-y-2 text-sm leading-relaxed text-[#44544E] dark:text-[#A4B5AF]">
                <li>1. اضغط على زر المشاركة في شريط Safari.</li>
                <li>2. اختر «إضافة إلى الشاشة الرئيسية».</li>
                <li>3. افتح «دفتر» من الشاشة الرئيسية ليعمل أوفلاين.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-xl bg-[#0D6B58] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#095445] dark:bg-[#2EB094] dark:text-[#0B1714]"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <span className="text-sm text-[#55645E] dark:text-[#93A69F]">
      من قائمة المتصفح (أو Chrome على أندرويد)، اختر «تثبيت التطبيق» أو «الإضافة إلى الشاشة الرئيسية» لاستخدامه كتطبيق مستقل أوفلاين.
    </span>
  );
};
