import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Logo } from './brand/Logo';
import { ADMIN_GROUP, NAV_GROUPS, type NavItem } from './layout/navigation';

interface SidebarProps {
  currentRoute: string;
  onNavigate: (path: string) => void;
  isOpen: boolean;
  onClose: () => void;
  workspaceName: string;
  planName: string;
  aiUsed: number | null;
  aiQuota: number | null;
  reminderCount: number;
  showAdmin?: boolean;
}

const FILLED = { fontVariationSettings: "'FILL' 1, 'wght' 450, 'GRAD' 0, 'opsz' 24" };

export const Sidebar: React.FC<SidebarProps> = ({
  currentRoute,
  onNavigate,
  isOpen,
  onClose,
  workspaceName,
  planName,
  aiUsed,
  aiQuota,
  reminderCount,
  showAdmin = false,
}) => {
  const reduceMotion = useReducedMotion();
  const settingsActive = currentRoute.startsWith('settings-');
  const quotaPercent = aiUsed !== null && aiQuota ? Math.min(100, Math.round((aiUsed / aiQuota) * 100)) : null;
  const quotaTight = quotaPercent !== null && quotaPercent >= 80;

  const renderItem = (item: NavItem) => {
    const active = currentRoute === item.route;
    const badge = item.route === 'ai-tasks' && reminderCount > 0 ? reminderCount : 0;
    return (
      <li key={item.route}>
        <button
          type="button"
          onClick={() => onNavigate(item.path)}
          aria-current={active ? 'page' : undefined}
          className={`group relative w-full h-10 flex items-center gap-3 px-3 rounded-[12px] text-[14px] text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-kraft ${
            active ? 'text-brand-ink font-semibold' : 'text-brand-paper/75 hover:text-brand-paper hover:bg-white/[0.06]'
          }`}
        >
          {active && (
            <motion.span
              layoutId="sidebar-active"
              transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 40 }}
              className="absolute inset-0 rounded-[12px] bg-brand-paper shadow-[0_8px_20px_-12px_rgba(0,0,0,0.6)]"
            />
          )}
          <span
            className={`relative material-symbols-outlined text-[21px] ${active ? 'text-brand-accent' : 'text-brand-muted-on-ink group-hover:text-brand-paper'}`}
            style={active ? FILLED : undefined}
          >
            {item.icon}
          </span>
          <span className="relative flex-1 truncate">{item.label}</span>
          {badge > 0 && (
            <span className="relative min-w-[22px] h-[22px] px-1.5 rounded-full bg-brand-red text-white text-[11px] font-bold leading-[22px] text-center tabular-nums">
              {badge > 99 ? '99+' : badge}
            </span>
          )}
        </button>
      </li>
    );
  };

  return (
    <aside
      aria-label="Điều hướng chính"
      className={`fixed left-0 top-0 h-dvh w-[264px] max-w-[86vw] bg-brand-ink text-brand-paper z-50 flex flex-col overflow-hidden select-none transition-transform duration-300 ease-out lg:translate-x-0 ${
        isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
      }`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-70 [background-image:radial-gradient(rgba(248,243,235,0.07)_1px,transparent_1px)] [background-size:22px_22px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 -bottom-24 w-72 h-72 rounded-full bg-brand-accent/35 blur-[90px]" />

      <div className="relative h-[72px] shrink-0 px-5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate('/overview')}
          aria-label="22.11 Creative, về trang tổng quan"
          className="rounded-[10px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-kraft"
        >
          <Logo size="sm" tone="paper" />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng menu"
          className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center text-brand-paper/80 hover:bg-white/10 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[22px]">close</span>
        </button>
      </div>

      <div className="relative px-4">
        <div className="flex items-center gap-3 rounded-[16px] border border-white/10 bg-white/[0.05] px-3 py-2.5">
          <span className="w-9 h-9 shrink-0 rounded-[10px] bg-brand-kraft text-brand-ink flex items-center justify-center font-display font-extrabold text-[15px]">
            {(workspaceName.trim()[0] ?? '2').toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[14px] font-semibold text-brand-paper">{workspaceName || 'Không gian làm việc'}</span>
            <span className="block truncate text-[12px] text-brand-muted-on-ink">Gói {planName || 'Miễn phí'}</span>
          </span>
        </div>
      </div>

      <nav className="relative flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-5 pb-4">
        {(showAdmin ? [...NAV_GROUPS, ADMIN_GROUP] : NAV_GROUPS).map((group) => (
          <div key={group.label} className="mb-5 last:mb-0">
            <p className="px-3 mb-1.5 text-[12px] font-medium text-brand-muted-on-ink">{group.label}</p>
            <ul className="flex flex-col gap-0.5">{group.items.map(renderItem)}</ul>
          </div>
        ))}
      </nav>

      <div className="relative shrink-0 px-4 pb-4 pt-3 border-t border-white/10">
        {quotaPercent !== null && (
          <button
            type="button"
            onClick={() => onNavigate('/settings/plans')}
            className="w-full text-left rounded-[14px] px-3 py-3 mb-2 bg-white/[0.05] hover:bg-white/[0.08] border border-white/10 cursor-pointer transition-colors"
          >
            <span className="flex items-center justify-between text-[12px]">
              <span className="text-brand-muted-on-ink">Lượt AI tháng này</span>
              <span className={`font-semibold tabular-nums ${quotaTight ? 'text-[#F2A49E]' : 'text-brand-paper'}`}>
                {aiUsed}/{aiQuota}
              </span>
            </span>
            <span className="mt-2 block h-1.5 rounded-full bg-white/10 overflow-hidden">
              <span
                className={`block h-full rounded-full ${quotaTight ? 'bg-brand-red' : 'bg-brand-kraft'}`}
                style={{ width: `${Math.max(quotaPercent, 3)}%` }}
              />
            </span>
            {quotaTight && <span className="mt-2 block text-[12px] text-brand-paper/80">Sắp hết lượt, xem gói lớn hơn</span>}
          </button>
        )}
        <button
          type="button"
          onClick={() => onNavigate('/settings/plans')}
          aria-current={settingsActive ? 'page' : undefined}
          className={`w-full h-10 flex items-center gap-3 px-3 rounded-[12px] text-[14px] text-left cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-kraft ${
            settingsActive ? 'bg-brand-paper text-brand-ink font-semibold' : 'text-brand-paper/75 hover:text-brand-paper hover:bg-white/[0.06]'
          }`}
        >
          <span
            className={`material-symbols-outlined text-[21px] ${settingsActive ? 'text-brand-accent' : 'text-brand-muted-on-ink'}`}
            style={settingsActive ? FILLED : undefined}
          >
            settings
          </span>
          Cài đặt
        </button>
      </div>
    </aside>
  );
};
