import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PageContainer, PageHeader } from '../ui';
import { SETTINGS_ITEMS } from '../layout/navigation';

interface SettingsShellProps {
  description: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const SettingsShell: React.FC<SettingsShellProps> = ({ description, actions, children }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <PageContainer>
      <PageHeader title="Cài đặt" description={description} actions={actions} />
      <nav aria-label="Mục cài đặt" className="-mt-1 flex gap-1 overflow-x-auto no-scrollbar border-b border-brand-line">
        {SETTINGS_ITEMS.map((item) => {
          const active = pathname === item.path;
          return (
            <button
              key={item.route}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => navigate(item.path)}
              className={`relative shrink-0 h-11 px-3.5 flex items-center gap-2 text-[14px] cursor-pointer transition-colors ${
                active ? 'font-semibold text-brand-ink' : 'text-brand-muted hover:text-brand-ink'
              }`}
            >
              <span className={`material-symbols-outlined text-[20px] ${active ? 'text-brand-accent' : ''}`}>{item.icon}</span>
              {item.label}
              {active && <span className="absolute left-2 right-2 -bottom-px h-[2px] rounded-full bg-brand-ink" />}
            </button>
          );
        })}
      </nav>
      {children}
    </PageContainer>
  );
};
