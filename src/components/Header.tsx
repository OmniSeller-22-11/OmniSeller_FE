import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { AiReminderResponse } from '../api/aiApi';
import { AccountMenu } from './layout/AccountMenu';

interface HeaderProps {
  workspaceName: string;
  pageLabel: string;
  subPageLabel?: string;
  onParentClick?: () => void;
  onMenuClick: () => void;
  onOpenPalette: () => void;
  onQuickSync: () => void;
  syncing: boolean;
  syncHint: string;
  reminders: AiReminderResponse[];
  onOpenReminders: () => void;
  userName: string;
  userEmail: string;
  userInitials: string;
  onNavigate: (path: string) => void;
  onLogout: () => void;
  workspaces?: Array<{ id: string; name: string; planName: string | null }>;
  currentWorkspaceId?: string;
  onSwitchWorkspace?: (workspaceId: string) => void;
}

const SEVERITY_DOT: Record<AiReminderResponse['severity'], string> = {
  critical: 'bg-brand-red',
  warning: 'bg-[#D08A1E]',
  info: 'bg-brand-kraft',
};

const iconButton =
  'relative w-10 h-10 rounded-full flex items-center justify-center text-brand-ink hover:bg-brand-sand/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink/30';

export const Header: React.FC<HeaderProps> = ({
  workspaceName,
  pageLabel,
  subPageLabel,
  onParentClick,
  onMenuClick,
  onOpenPalette,
  onQuickSync,
  syncing,
  syncHint,
  reminders,
  onOpenReminders,
  userName,
  userEmail,
  userInitials,
  onNavigate,
  onLogout,
  workspaces,
  currentWorkspaceId,
  onSwitchWorkspace,
}) => {
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const count = reminders.length;
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

  useEffect(() => {
    if (!bellOpen) return;
    const onPointer = (event: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) setBellOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setBellOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [bellOpen]);

  return (
    <header className="fixed top-0 right-0 left-0 lg:left-[264px] h-16 z-40 bg-brand-paper/85 backdrop-blur-md border-b border-brand-line">
      <div className="h-full flex items-center gap-2 px-3 sm:px-5 lg:px-8">
        <button type="button" onClick={onMenuClick} aria-label="Mở menu" className={`${iconButton} lg:hidden`}>
          <span className="material-symbols-outlined text-[24px]">menu</span>
        </button>

        <nav aria-label="Vị trí hiện tại" className="min-w-0 flex items-center gap-1.5 text-[14px]">
          <span className="hidden md:inline truncate max-w-[180px] text-brand-muted">{workspaceName}</span>
          <span className="hidden md:inline text-brand-line" aria-hidden="true">/</span>
          {subPageLabel ? (
            <>
              <button type="button" onClick={onParentClick} className="truncate text-brand-muted hover:text-brand-ink cursor-pointer">
                {pageLabel}
              </button>
              <span className="text-brand-line" aria-hidden="true">/</span>
              <span className="truncate font-semibold text-brand-ink">{subPageLabel}</span>
            </>
          ) : (
            <span className="truncate font-semibold text-brand-ink">{pageLabel}</span>
          )}
        </nav>

        <div className="flex-1" />

        <button
          type="button"
          onClick={onOpenPalette}
          className="hidden md:flex items-center gap-2 h-10 w-[240px] xl:w-[300px] pl-3 pr-2 rounded-full border border-brand-line bg-white/70 text-[14px] text-brand-muted hover:border-brand-ink/30 hover:bg-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink/30"
        >
          <span className="material-symbols-outlined text-[20px]">search</span>
          <span className="flex-1 text-left truncate">Tìm trang, thao tác</span>
          <kbd className="h-6 px-1.5 rounded-[6px] border border-brand-line bg-brand-paper text-[11px] font-medium text-brand-muted flex items-center">
            {isMac ? '⌘K' : 'Ctrl K'}
          </kbd>
        </button>
        <button type="button" onClick={onOpenPalette} aria-label="Tìm trang hoặc thao tác" className={`${iconButton} md:hidden`}>
          <span className="material-symbols-outlined text-[22px]">search</span>
        </button>

        <button
          type="button"
          onClick={onQuickSync}
          disabled={syncing}
          title={syncHint}
          className="hidden sm:flex items-center gap-2 h-10 px-4 rounded-full bg-brand-ink text-brand-paper text-[14px] font-semibold hover:bg-[#2E2924] disabled:opacity-70 disabled:cursor-wait transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-paper focus-visible:ring-brand-ink"
        >
          <span className={`material-symbols-outlined text-[19px] ${syncing ? 'animate-spin' : ''}`}>sync</span>
          {syncing ? 'Đang gửi yêu cầu' : 'Đồng bộ'}
        </button>
        <button type="button" onClick={onQuickSync} disabled={syncing} aria-label="Đồng bộ gian hàng" title={syncHint} className={`${iconButton} sm:hidden`}>
          <span className={`material-symbols-outlined text-[22px] ${syncing ? 'animate-spin' : ''}`}>sync</span>
        </button>

        <div ref={bellRef} className="relative">
          <button
            type="button"
            onClick={() => setBellOpen((value) => !value)}
            aria-label={count > 0 ? `${count} việc AI cần xử lý` : 'Thông báo'}
            aria-expanded={bellOpen}
            className={iconButton}
          >
            <span className="material-symbols-outlined text-[23px]">notifications</span>
            {count > 0 && (
              <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-red text-white text-[10px] font-bold leading-[18px] text-center ring-2 ring-brand-paper tabular-nums">
                {count > 9 ? '9+' : count}
              </span>
            )}
          </button>
          <AnimatePresence>
            {bellOpen && (
              <motion.div
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.16 }}
                className="absolute right-0 top-full mt-2 w-[340px] max-w-[calc(100vw-24px)] rounded-[18px] bg-white border border-brand-line shadow-[0_24px_60px_-24px_rgba(20,20,20,0.45)] overflow-hidden z-[60]"
              >
                <div className="flex items-center justify-between px-4 pt-4 pb-2">
                  <p className="font-display text-[16px] font-bold text-brand-ink">Việc cần xử lý</p>
                  {count > 0 && <span className="text-[12px] text-brand-muted">{count} việc đang mở</span>}
                </div>
                {count === 0 ? (
                  <div className="px-4 pb-5 pt-2 text-[14px] text-brand-muted">
                    Chưa có việc nào cần bạn để ý. Trợ lý AI sẽ báo ở đây khi tồn kho thấp, quảng cáo lỗ hoặc nội dung thiếu từ khóa.
                  </div>
                ) : (
                  <ul className="px-2 pb-2 max-h-[320px] overflow-y-auto">
                    {reminders.slice(0, 5).map((reminder) => (
                      <li key={reminder.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setBellOpen(false);
                            onOpenReminders();
                          }}
                          className="w-full flex gap-3 px-2.5 py-2.5 rounded-[12px] text-left hover:bg-brand-paper cursor-pointer"
                        >
                          <span className={`mt-1.5 w-2 h-2 shrink-0 rounded-full ${SEVERITY_DOT[reminder.severity]}`} />
                          <span className="min-w-0">
                            <span className="block text-[14px] font-medium text-brand-ink line-clamp-2">{reminder.title}</span>
                            {reminder.subtitle && <span className="block text-[12px] text-brand-muted line-clamp-1">{reminder.subtitle}</span>}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setBellOpen(false);
                    onOpenReminders();
                  }}
                  className="w-full h-11 border-t border-brand-line text-[14px] font-semibold text-brand-ink hover:bg-brand-paper cursor-pointer"
                >
                  Mở Trợ lý AI
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <AccountMenu
          name={userName}
          email={userEmail}
          initials={userInitials}
          onNavigate={onNavigate}
          onLogout={onLogout}
          workspaces={workspaces}
          currentWorkspaceId={currentWorkspaceId}
          onSwitchWorkspace={onSwitchWorkspace}
          placement="bottom"
          trigger={({ open, toggle }) => (
            <button
              type="button"
              onClick={toggle}
              aria-label="Tài khoản"
              aria-expanded={open}
              className="ml-1 w-10 h-10 rounded-full bg-brand-ink text-brand-paper text-[13px] font-bold flex items-center justify-center hover:ring-4 hover:ring-brand-sand transition-shadow cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-kraft/60"
            >
              {userInitials}
            </button>
          )}
        />
      </div>
    </header>
  );
};
