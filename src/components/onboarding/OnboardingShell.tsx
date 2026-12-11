import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '../brand/Logo';

interface OnboardingShellProps {
  step: 2 | 3 | 4;
  title: string;
  description: string;
  children: React.ReactNode;
}

const STEPS = [
  { index: 1, label: 'Tạo tài khoản' },
  { index: 2, label: 'Chọn gói' },
  { index: 3, label: 'Kết nối gian hàng' },
  { index: 4, label: 'Sức khoẻ lãi' },
];

export const OnboardingShell: React.FC<OnboardingShellProps> = ({ step, title, description, children }) => {
  const navigate = useNavigate();
  return (
    <div className="relative min-h-dvh bg-brand-paper overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-70 [background-image:radial-gradient(rgba(20,20,20,0.05)_1px,transparent_1px)] [background-size:22px_22px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 -right-40 w-[520px] h-[520px] rounded-full bg-brand-kraft/25 blur-[120px]" />
      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <header className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <Logo size="md" />
          <nav aria-label="Các bước thiết lập">
            <ol className="flex items-center gap-2 sm:gap-3">
              {STEPS.map((item, index) => {
                const done = item.index < step;
                const current = item.index === step;
                return (
                  <li key={item.index} className="flex items-center gap-2 sm:gap-3" aria-current={current ? 'step' : undefined}>
                    <span className="flex items-center gap-2">
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-bold ${
                          done ? 'bg-success text-white' : current ? 'bg-brand-ink text-brand-paper' : 'bg-white border border-brand-line text-brand-muted'
                        }`}
                      >
                        {done ? <span className="material-symbols-outlined text-[16px]">check</span> : item.index}
                      </span>
                      <span className={`text-[14px] ${current ? 'font-semibold text-brand-ink' : 'text-brand-muted'} ${current ? '' : 'hidden sm:inline'}`}>{item.label}</span>
                    </span>
                    {index < STEPS.length - 1 && <span aria-hidden="true" className={`w-6 sm:w-10 h-[2px] rounded-full ${done ? 'bg-success' : 'bg-brand-line'}`} />}
                  </li>
                );
              })}
            </ol>
          </nav>
        </header>
        <main className="mt-10 sm:mt-14">
          <div className="text-center max-w-[640px] mx-auto">
            <h1 className="font-display text-[clamp(28px,3.4vw,42px)] leading-[1.08] font-extrabold tracking-[-0.035em] text-brand-ink text-balance">{title}</h1>
            <p className="mt-3 text-[16px] leading-[26px] text-brand-muted">{description}</p>
          </div>
          <div className="mt-10">{children}</div>
          <p className="mt-10 text-center text-[14px] text-brand-muted">
            Muốn làm sau?{' '}
            <button type="button" onClick={() => navigate('/overview')} className="font-semibold text-brand-ink underline underline-offset-4 decoration-brand-line hover:decoration-brand-ink cursor-pointer">
              Vào trang tổng quan
            </button>
          </p>
        </main>
      </div>
    </div>
  );
};
