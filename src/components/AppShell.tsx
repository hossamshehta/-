import React from 'react';
import {
  ArrowLeftRight,
  Bell,
  CalendarCheck2,
  Eye,
  EyeOff,
  HandCoins,
  LayoutDashboard,
  Lock,
  Plus,
  Repeat2,
  Settings,
} from 'lucide-react';
import type { ActiveTab } from '../types/models';

interface AppShellProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onQuickAddTransaction: () => void;
  pinEnabled: boolean;
  onLockNow: () => void;
  privacyMasked: boolean;
  onTogglePrivacy: () => void;
  reminderCount: number;
  onOpenReminders: () => void;
  children: React.ReactNode;
}

const DESKTOP_NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'الرئيسية', icon: LayoutDashboard },
  { id: 'obligations', label: 'الالتزامات', icon: Repeat2 },
  { id: 'debts', label: 'الديون', icon: HandCoins },
  { id: 'transactions', label: 'المعاملات', icon: ArrowLeftRight },
  { id: 'summary', label: 'الملخص', icon: CalendarCheck2 },
  { id: 'settings', label: 'الإعدادات', icon: Settings },
];

// Keep mobile bottom nav crisp with 5 thumb-friendly tabs; Settings sits in the compact top header
const MOBILE_BOTTOM_ITEMS = DESKTOP_NAV_ITEMS.filter((item) => item.id !== 'settings');

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  onQuickAddTransaction,
  pinEnabled,
  onLockNow,
  privacyMasked,
  onTogglePrivacy,
  reminderCount,
  onOpenReminders,
  children,
}) => {
  return (
    <div className="flex min-h-screen bg-[#F6F8F7] text-[#111D18] dark:bg-[#0E1513] dark:text-[#ECF3F0]">
      {/* Desktop RTL Sidebar (right edge) */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-l lg:border-[#E3E9E6] lg:bg-white lg:dark:border-[#24322D] lg:dark:bg-[#131C19] no-print">
        <div className="flex h-full flex-col px-5 py-6">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D6B58] text-white dark:bg-[#2EB094] dark:text-[#0B1714]">
                <CalendarCheck2 className="h-5 w-5" />
              </div>
              <span className="truncate text-base font-bold tracking-tight whitespace-nowrap">
                دفتر الالتزامات
              </span>
            </div>
          </div>

          {/* Utility Row: Eye Privacy Toggle + Reminder Bell */}
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePrivacy}
              aria-label={privacyMasked ? 'إظهار الأرصدة' : 'إخفاء الأرصدة'}
              className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E3E9E6] px-2.5 text-xs font-semibold text-[#4B5C55] transition-colors hover:bg-[#F3F6F4] dark:border-[#24322D] dark:text-[#9CB0A8] dark:hover:bg-[#1A2622] whitespace-nowrap"
            >
              {privacyMasked ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span>{privacyMasked ? 'إظهار' : 'إخفاء'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenReminders}
              aria-label={reminderCount > 0 ? `التذكيرات (${reminderCount})` : 'التذكيرات'}
              className="relative flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E3E9E6] px-2.5 text-xs font-semibold text-[#4B5C55] transition-colors hover:bg-[#F3F6F4] dark:border-[#24322D] dark:text-[#9CB0A8] dark:hover:bg-[#1A2622] whitespace-nowrap"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>التذكيرات</span>
              {reminderCount > 0 && (
                <span className="text-[11px] font-bold text-[#B91C1C] tabular-nums dark:text-[#F87171]">
                  ({reminderCount})
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onQuickAddTransaction}
            className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D6B58] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#095445] active:scale-[0.99] dark:bg-[#2EB094] dark:text-[#0B1714] dark:hover:bg-[#259B81] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>تسجيل معاملة سريعة</span>
          </button>

          <nav className="mt-5 flex flex-1 flex-col gap-1" aria-label="التنقل الرئيسي">
            {DESKTOP_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#E9F3F0] text-[#0D6B58] dark:bg-[#1D2B26] dark:text-[#2EB094]'
                      : 'text-[#4B5C55] hover:bg-[#F3F6F4] hover:text-[#111D18] dark:text-[#9CB0A8] dark:hover:bg-[#1A2622] dark:hover:text-[#ECF3F0]'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-auto border-t border-[#E3E9E6] pt-4 dark:border-[#24322D]">
            {pinEnabled ? (
              <button
                type="button"
                onClick={onLockNow}
                className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-[#4B5C55] transition-colors hover:bg-[#F3F6F4] hover:text-[#111D18] dark:text-[#9CB0A8] dark:hover:bg-[#1A2622] dark:hover:text-[#ECF3F0]"
              >
                <Lock className="h-4 w-4 shrink-0" />
                <span>قفل التطبيق الآن</span>
              </button>
            ) : (
              <p className="px-2 text-xs leading-relaxed text-[#64756E] dark:text-[#869A93]">
                جميع بياناتك محفوظة محلياً على هذا الجهاز فقط دون اتصال بالإنترنت.
              </p>
            )}
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Mobile Top Header (52px + 64px bottom nav = 116px < 15% of 844px) */}
        <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between gap-2 border-b border-[#E3E9E6] bg-white/95 px-3 backdrop-blur-md lg:hidden dark:border-[#24322D] dark:bg-[#131C19]/95 no-print">
          <span className="truncate text-sm font-bold tracking-tight whitespace-nowrap">
            دفتر الالتزامات
          </span>
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={onTogglePrivacy}
              aria-label={privacyMasked ? 'إظهار الأرصدة' : 'إخفاء الأرصدة'}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#4B5C55] hover:bg-[#F0F4F2] dark:text-[#9CB0A8] dark:hover:bg-[#1D2B26]"
            >
              {privacyMasked ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenReminders}
              aria-label={reminderCount > 0 ? `التذكيرات (${reminderCount})` : 'التذكيرات'}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl text-[#4B5C55] hover:bg-[#F0F4F2] dark:text-[#9CB0A8] dark:hover:bg-[#1D2B26]"
            >
              <Bell className="h-4 w-4" />
              {reminderCount > 0 && (
                <span className="absolute left-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B91C1C] px-1 text-[10px] font-bold text-white tabular-nums">
                  {reminderCount}
                </span>
              )}
            </button>
            {pinEnabled && (
              <button
                type="button"
                onClick={onLockNow}
                aria-label="قفل التطبيق الآن"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#4B5C55] hover:bg-[#F0F4F2] dark:text-[#9CB0A8] dark:hover:bg-[#1D2B26]"
              >
                <Lock className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectTab('settings')}
              aria-label="الإعدادات"
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                activeTab === 'settings'
                  ? 'bg-[#E9F3F0] text-[#0D6B58] dark:bg-[#1D2B26] dark:text-[#2EB094]'
                  : 'text-[#4B5C55] hover:bg-[#F0F4F2] dark:text-[#9CB0A8]'
              }`}
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">
          {children}
        </main>
      </div>

      {/* Fixed Mobile Bottom Navigation Bar (64px) */}
      <nav
        aria-label="التنقل السفلي"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 items-center border-t border-[#E3E9E6] bg-white/95 backdrop-blur-md lg:hidden dark:border-[#24322D] dark:bg-[#131C19]/95 no-print"
      >
        {MOBILE_BOTTOM_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-1 px-1 transition-colors ${
                active
                  ? 'text-[#0D6B58] dark:text-[#2EB094]'
                  : 'text-[#64756E] hover:text-[#111D18] dark:text-[#869A93] dark:hover:text-[#ECF3F0]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
