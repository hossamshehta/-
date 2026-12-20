import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthLabel } from '../utils/finance';

interface MonthSwitcherProps {
  monthKey: string;
  onChange: (nextMonthKey: string) => void;
  shiftMonth: (monthKey: string, delta: number) => string;
  compact?: boolean;
}

export const MonthSwitcher: React.FC<MonthSwitcherProps> = ({
  monthKey,
  onChange,
  shiftMonth,
  compact = false,
}) => {
  return (
    <div
      className={`inline-flex items-center rounded-xl border border-[#E3E9E6] bg-white dark:border-[#24322D] dark:bg-[#151F1C] ${
        compact ? 'h-10' : 'h-11'
      }`}
    >
      {/* In RTL, right chevron goes back to previous month, left chevron advances to next month */}
      <button
        type="button"
        onClick={() => onChange(shiftMonth(monthKey, -1))}
        aria-label="الشهر السابق"
        className="flex h-full w-10 items-center justify-center rounded-r-xl text-[#44544E] transition-colors hover:bg-[#F0F4F2] hover:text-[#111D18] dark:text-[#A4B5AF] dark:hover:bg-[#1D2B26] dark:hover:text-[#ECF3F0]"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
      <span
        className="min-w-[116px] px-2 text-center text-sm font-semibold text-[#111D18] tabular-nums whitespace-nowrap dark:text-[#ECF3F0]"
        aria-live="polite"
      >
        {formatMonthLabel(monthKey)}
      </span>
      <button
        type="button"
        onClick={() => onChange(shiftMonth(monthKey, 1))}
        aria-label="الشهر التالي"
        className="flex h-full w-10 items-center justify-center rounded-l-xl text-[#44544E] transition-colors hover:bg-[#F0F4F2] hover:text-[#111D18] dark:text-[#A4B5AF] dark:hover:bg-[#1D2B26] dark:hover:text-[#ECF3F0]"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
    </div>
  );
};
