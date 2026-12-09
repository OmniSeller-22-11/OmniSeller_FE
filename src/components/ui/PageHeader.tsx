import React from 'react';

interface PageHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, description, actions, meta, className = '' }) => (
  <div className={`flex flex-col gap-4 md:flex-row md:items-end md:justify-between ${className}`}>
    <div className="min-w-0">
      {meta && <div className="mb-2 flex flex-wrap items-center gap-2 text-[13px] text-brand-muted">{meta}</div>}
      <h1 className="font-display text-[clamp(26px,2.4vw,34px)] leading-[1.1] font-bold tracking-[-0.03em] text-brand-ink text-balance">{title}</h1>
      {description && <p className="mt-2 max-w-[680px] text-[15px] leading-[24px] text-brand-muted">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

interface PageContainerProps {
  children: React.ReactNode;
  width?: 'default' | 'narrow' | 'wide';
  className?: string;
}

const WIDTHS: Record<NonNullable<PageContainerProps['width']>, string> = {
  narrow: 'max-w-[1040px]',
  default: 'max-w-[1320px]',
  wide: 'max-w-[1560px]',
};

export const PageContainer: React.FC<PageContainerProps> = ({ children, width = 'default', className = '' }) => (
  <div className={`w-full px-4 sm:px-6 lg:px-8 pt-6 lg:pt-8 pb-20 mx-auto flex flex-col gap-6 ${WIDTHS[width]} ${className}`}>{children}</div>
);

interface SectionCardProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}

export const SectionCard: React.FC<SectionCardProps> = ({ title, description, action, children, className = '', bodyClassName = '', id }) => (
  <section id={id} className={`rounded-[22px] bg-white border border-brand-line shadow-[0_1px_0_rgba(20,20,20,0.03),0_16px_36px_-30px_rgba(20,20,20,0.4)] ${className}`}>
    {(title || action) && (
      <header className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 pb-1">
        <div className="min-w-0">
          {title && <h2 className="font-display text-[18px] leading-[26px] font-bold tracking-[-0.015em] text-brand-ink">{title}</h2>}
          {description && <p className="mt-0.5 text-[13px] leading-[20px] text-brand-muted">{description}</p>}
        </div>
        {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
      </header>
    )}
    <div className={bodyClassName || 'px-5 sm:px-6 pb-5 pt-3'}>{children}</div>
  </section>
);
