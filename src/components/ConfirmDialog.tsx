import React from 'react';
import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'إلغاء',
  danger = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E3E9E6] bg-white p-6 dark:border-[#24322D] dark:bg-[#151F1C]">
        <div className="mb-3 flex items-start justify-between gap-4">
          <h3 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">{title}</h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="إغلاق"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#55645E] hover:bg-[#F0F4F2] dark:text-[#93A69F] dark:hover:bg-[#1D2B26]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-sm leading-relaxed text-[#44544E] dark:text-[#A4B5AF]">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-xl border border-[#E3E9E6] px-5 py-2 text-sm font-semibold text-[#111D18] transition-colors hover:bg-[#F0F4F2] dark:border-[#24322D] dark:text-[#ECF3F0] dark:hover:bg-[#1D2B26] whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] rounded-xl px-5 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap ${
              danger
                ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                : 'bg-[#0D6B58] hover:bg-[#095445] dark:bg-[#2EB094] dark:text-[#0B1714]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
