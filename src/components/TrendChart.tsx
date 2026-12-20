import React, { useState } from 'react';
import type { CurrencyCode } from '../types/models';
import type { TrendMonthPoint } from '../utils/finance';
import { displayCurrency, formatMonthLabel } from '../utils/finance';

interface TrendChartProps {
  points: TrendMonthPoint[];
  currency: CurrencyCode;
  masked: boolean;
}

export const TrendChart: React.FC<TrendChartProps> = ({ points, currency, masked }) => {
  const [activeIdx, setActiveIdx] = useState<number>(Math.max(0, points.length - 1));
  const maxVal = Math.max(
    1,
    ...points.map((p) => Math.max(p.income, p.expense)),
  );

  const selected = points[activeIdx] ?? points[points.length - 1];

  return (
    <section className="rounded-2xl border border-[#E3E9E6] bg-white p-5 sm:p-6 dark:border-[#24322D] dark:bg-[#151F1C]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#111D18] dark:text-[#ECF3F0]">
            اتجاه الدخل والمصروفات (آخر 6 شهور)
          </h2>
          {selected && (
            <p className="mt-1 text-xs text-[#55645E] tabular-nums dark:text-[#93A69F]">
              {formatMonthLabel(selected.monthKey)} · دخل{' '}
              <strong className="text-[#0D6B58] dark:text-[#2EB094]">
                {displayCurrency(selected.income, currency, masked)}
              </strong>{' '}
              · مصروف{' '}
              <strong className="text-[#B91C1C] dark:text-[#F87171]">
                {displayCurrency(selected.expense, currency, masked)}
              </strong>
            </p>
          )}
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-[#55645E] dark:text-[#93A69F]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#0D6B58] dark:bg-[#2EB094]" aria-hidden="true" />
            الدخل
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#C94A4A] dark:bg-[#F87171]" aria-hidden="true" />
            المصروفات
          </span>
        </div>
      </div>

      {/* Responsive SVG Bar Chart */}
      <div className="mt-5">
        <div className="grid grid-cols-6 items-end gap-2 sm:gap-4" dir="ltr">
          {points.map((pt, idx) => {
            const incomePct = Math.max(pt.income > 0 ? 4 : 0, Math.round((pt.income / maxVal) * 100));
            const expensePct = Math.max(pt.expense > 0 ? 4 : 0, Math.round((pt.expense / maxVal) * 100));
            const isSelected = idx === activeIdx;

            return (
              <button
                key={pt.monthKey}
                type="button"
                onClick={() => setActiveIdx(idx)}
                onFocus={() => setActiveIdx(idx)}
                onMouseEnter={() => setActiveIdx(idx)}
                aria-label={`${formatMonthLabel(pt.monthKey)}: دخل ${displayCurrency(pt.income, currency, masked)}، مصروف ${displayCurrency(pt.expense, currency, masked)}`}
                className={`group flex flex-col items-center rounded-xl px-1 pb-2 pt-3 transition-colors ${
                  isSelected
                    ? 'bg-[#F1F6F4] dark:bg-[#1B2823]'
                    : 'hover:bg-[#F7FAF8] dark:hover:bg-[#18231F]'
                }`}
              >
                <div className="flex h-36 w-full items-end justify-center gap-1 sm:h-40 sm:gap-1.5">
                  <div
                    className="w-3 rounded-t-md bg-[#0D6B58] transition-all duration-300 sm:w-5 dark:bg-[#2EB094]"
                    style={{ height: `${incomePct}%` }}
                  />
                  <div
                    className="w-3 rounded-t-md bg-[#C94A4A] transition-all duration-300 sm:w-5 dark:bg-[#F87171]"
                    style={{ height: `${expensePct}%` }}
                  />
                </div>
                <span
                  className={`mt-2.5 text-[11px] font-semibold whitespace-nowrap ${
                    isSelected
                      ? 'text-[#111D18] dark:text-[#ECF3F0]'
                      : 'text-[#64756E] dark:text-[#869A93]'
                  }`}
                >
                  {pt.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
