import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { aiApi } from '../api/aiApi';

interface SidebarProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
  unreadAiTasks?: number;
  /** Mobile drawer state. Ignored from `lg:` up, where the sidebar is always visible. */
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentRoute,
  onNavigate: onNavigateProp,
  unreadAiTasks,
  isOpen = false,
  onClose,
}) => {
  // Navigating on mobile should also dismiss the drawer.
  const onNavigate = (route: string) => {
    onNavigateProp(route);
    onClose?.();
  };
  const { user, workspace } = useAuth();
  const [reminderCount, setReminderCount] = useState(0);

  useEffect(() => {
    if (!workspace?.id) return;
    aiApi.getReminders(workspace.id)
      .then(res => {
        const reminders = res.data?.data ?? [];
        setReminderCount(reminders.filter((r: { status: string }) => r.status === 'open').length);
      })
      .catch(() => {});
  }, [workspace?.id]);

  const badgeCount = unreadAiTasks ?? reminderCount;
  const userName = user?.name || 'Người dùng';
  const userInitials = userName.split(' ').map((w: string) => w[0]).join('').slice(-2).toUpperCase();
  const workspaceName = workspace?.name || '';

  const isSettingsActive =
    currentRoute === 'settings-plans' ||
    currentRoute === 'settings-staff' ||
    currentRoute === 'settings-activity';

  return (
    <aside
      className={`fixed left-0 top-0 h-full w-[240px] bg-white border-r border-outline-border z-50 flex flex-col justify-between select-none transition-transform duration-200 lg:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex flex-col">
        {/* Brand Header */}
        <div
          onClick={() => onNavigate('overview')}
          className="h-16 px-4 flex items-center gap-2.5 border-b border-outline-border cursor-pointer hover:bg-surface-container-low/50 transition-colors"
        >
          <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center text-white font-heading font-bold text-[18px] shadow-sm shrink-0">
            O
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-heading text-[15px] font-bold text-primary tracking-tight truncate leading-tight">
              OmniSeller
            </span>
            <span className=" text-[10px] leading-none text-on-surface-muted font-medium mt-0.5">
              AI Commerce OS
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="p-3">
          <div className="px-2 pb-2 pt-1">
            <span className=" text-[11px] uppercase tracking-wider text-on-surface-muted/80 font-semibold">
              Vận hành
            </span>
          </div>
          <nav className="space-y-1">
            {/* Tổng quan */}
            <button
              onClick={() => onNavigate('overview')}
              type="button"
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors  text-[14px] text-left ${
                currentRoute === 'overview'
                  ? 'bg-primary-container text-white font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">grid_view</span>
              <span>Tổng quan</span>
            </button>

            {/* Sản phẩm */}
            <button
              onClick={() => onNavigate('products')}
              type="button"
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors  text-[14px] text-left ${
                currentRoute === 'products'
                  ? 'bg-primary-container text-white font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">inventory_2</span>
              <span>Sản phẩm</span>
            </button>

            {/* Gian hàng */}
            <button
              onClick={() => onNavigate('stores')}
              type="button"
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors  text-[14px] text-left ${
                currentRoute === 'stores'
                  ? 'bg-primary-container text-white font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">storefront</span>
              <span>Gian hàng</span>
            </button>

            {/* Tác vụ AI */}
            <button
              onClick={() => onNavigate('ai-tasks')}
              type="button"
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors  text-[14px] text-left ${
                currentRoute === 'ai-tasks'
                  ? 'bg-primary-container text-white font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[20px]">smart_toy</span>
                <span>Tác vụ AI</span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold leading-none ${
                  currentRoute === 'ai-tasks'
                    ? 'bg-white/20 text-white'
                    : 'bg-primary-container text-white'
                }`}
              >
                {badgeCount > 0 ? badgeCount + " mới" : ""}
              </span>
            </button>
          </nav>

          {/* Flow B Section */}
          <div className="px-2 pb-2 pt-3 mt-2">
            <span className=" text-[11px] uppercase tracking-wider text-on-surface-muted/80 font-semibold">
              Phân tích
            </span>
          </div>
          <nav className="space-y-1 px-3">
            <button
              onClick={() => onNavigate('pricing')}
              type="button"
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors  text-[14px] text-left ${
                currentRoute === 'pricing'
                  ? 'bg-primary-container text-white font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">calculate</span>
              <span>Lợi nhuận P&L</span>
            </button>

            <button
              onClick={() => onNavigate('ads')}
              type="button"
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors  text-[14px] text-left ${
                currentRoute === 'ads'
                  ? 'bg-primary-container text-white font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">campaign</span>
              <span>Quảng cáo</span>
            </button>

            <button
              onClick={() => onNavigate('promotions')}
              type="button"
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors  text-[14px] text-left ${
                currentRoute === 'promotions'
                  ? 'bg-primary-container text-white font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">sell</span>
              <span>Khuyến mãi</span>
            </button>

            <button
              onClick={() => onNavigate('content-check')}
              type="button"
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors  text-[14px] text-left ${
                currentRoute === 'content-check'
                  ? 'bg-primary-container text-white font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">verified</span>
              <span>Kiểm tra nội dung</span>
            </button>

            <button
              onClick={() => onNavigate('report')}
              type="button"
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors  text-[14px] text-left ${
                currentRoute === 'report'
                  ? 'bg-primary-container text-white font-semibold shadow-xs'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">analytics</span>
              <span>Báo cáo</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Bottom Settings & User Profile */}
      <div className="border-t border-outline-border bg-white p-3 flex flex-col gap-2">
        <nav>
          <button
            onClick={() => onNavigate('settings-plans')}
            type="button"
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors  text-[14px] text-left ${
              isSettingsActive
                ? 'bg-primary-container text-white font-semibold shadow-xs'
                : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">settings</span>
            <span>Cài đặt hệ thống</span>
          </button>
        </nav>

        {/* User Card */}
        <div className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-surface-container-low transition-colors">
          <div className="w-8 h-8 rounded-full bg-surface-container-highest text-primary flex items-center justify-center font-bold text-[12px] shrink-0">
            {userInitials}
          </div>
          <div className="flex-1 min-w-0">
            <p className=" text-[13px] font-semibold text-on-surface truncate leading-tight">
              {userName}
            </p>
            <p className=" text-[11px] text-on-surface-muted truncate leading-none mt-0.5">
              Chủ tài khoản{workspaceName ? ' • ' + workspaceName : ''}
            </p>
          </div>
          <button
            aria-label="Tuỳ chọn tài khoản"
            className="p-1 text-on-surface-muted hover:text-on-surface transition-colors rounded"
            type="button"
            onClick={() => onNavigate('settings-staff')}
          >
            <span className="material-symbols-outlined text-[18px]">more_vert</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
