import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SETTINGS_ITEMS } from './navigation';

interface AccountMenuProps {
  name: string;
  email: string;
  initials: string;
  onNavigate: (path: string) => void;
  onLogout: () => void;
  placement: 'top' | 'bottom';
  trigger: (props: { open: boolean; toggle: () => void }) => React.ReactNode;
  workspaces?: Array<{ id: string; name: string; planName: string | null }>;
  currentWorkspaceId?: string;
  onSwitchWorkspace?: (workspaceId: string) => void;
}

export const AccountMenu: React.FC<AccountMenuProps> = ({ name, email, initials, onNavigate, onLogout, placement, trigger, workspaces = [], currentWorkspaceId, onSwitchWorkspace }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const go = (path: string) => {
    setOpen(false);
    onNavigate(path);
  };

  return (
    <div ref={rootRef} className="relative">
      {trigger({ open, toggle: () => setOpen((value) => !value) })}
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: placement === 'top' ? 6 : -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.16 }}
            className={`absolute z-[60] w-[264px] rounded-[18px] bg-white text-brand-ink border border-brand-line shadow-[0_24px_60px_-24px_rgba(20,20,20,0.45)] p-2 ${
              placement === 'top' ? 'bottom-full mb-2 left-0' : 'top-full mt-2 right-0'
            }`}
          >
            <div className="flex items-center gap-3 px-2.5 py-2.5">
              <span className="flex w-10 h-10 shrink-0 items-center justify-center rounded-full bg-brand-ink text-brand-paper text-[13px] font-bold">{initials}</span>
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-semibold">{name}</span>
                <span className="block truncate text-[12px] text-brand-muted">{email}</span>
              </span>
            </div>
            <div className="my-1 h-px bg-brand-line" />
            {workspaces.length > 1 && onSwitchWorkspace && (
              <>
                <p className="px-2.5 pt-1.5 pb-1 text-[12px] text-brand-muted">Chuyển workspace</p>
                {workspaces.map((item) => {
                  const current = item.id === currentWorkspaceId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={current}
                      disabled={current}
                      onClick={() => {
                        setOpen(false);
                        onSwitchWorkspace(item.id);
                      }}
                      className="w-full flex items-center gap-3 px-2.5 h-10 rounded-[12px] text-[14px] text-left hover:bg-brand-paper cursor-pointer disabled:cursor-default disabled:hover:bg-transparent"
                    >
                      <span className={`material-symbols-outlined text-[20px] ${current ? 'text-brand-ink' : 'text-brand-muted'}`}>{current ? 'radio_button_checked' : 'radio_button_unchecked'}</span>
                      <span className="min-w-0 flex-1 truncate">{item.name}</span>
                      {item.planName && <span className="text-[11px] text-brand-muted">{item.planName}</span>}
                    </button>
                  );
                })}
                <div className="my-1 h-px bg-brand-line" />
              </>
            )}
            {SETTINGS_ITEMS.map((item) => (
              <button
                key={item.route}
                type="button"
                role="menuitem"
                onClick={() => go(item.path)}
                className="w-full flex items-center gap-3 px-2.5 h-10 rounded-[12px] text-[14px] text-left hover:bg-brand-paper cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px] text-brand-muted">{item.icon}</span>
                {item.label}
              </button>
            ))}
            <button
              type="button"
              role="menuitem"
              onClick={() => go('/')}
              className="w-full flex items-center gap-3 px-2.5 h-10 rounded-[12px] text-[14px] text-left hover:bg-brand-paper cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px] text-brand-muted">home</span>
              Trang giới thiệu 22.11
            </button>
            <div className="my-1 h-px bg-brand-line" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="w-full flex items-center gap-3 px-2.5 h-10 rounded-[12px] text-[14px] text-left text-brand-accent hover:bg-[#FBEDEB] cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
              Đăng xuất
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
