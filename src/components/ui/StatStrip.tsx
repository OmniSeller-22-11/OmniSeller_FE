import React from 'react';

export interface StatItem {
  label: string;
  value: React.ReactNode;
  suffix?: React.ReactNode;
  tone?: 'default' | 'good' | 'bad' | 'warn';
  title?: string;
}

const TONE: Record<NonNullable<StatItem['tone']>, string> = {
  default: 'text-brand-ink',
  good: 'text-success',
  bad: 'text-brand-accent',
  warn: 'text-warning',
};

export const StatStrip: React.FC<{ items: StatItem[] }> = ({ items }) => (
  <dl
    className={`grid grid-cols-1 gap-px overflow-hidden rounded-[22px] bg-brand-line border border-brand-line ${
      items.length >= 4 ? 'sm:grid-cols-2 xl:grid-cols-4' : 'sm:grid-cols-3'
    }`}
  >
    {items.map((item) => (
      <div key={item.label} className="bg-white px-5 py-3.5 sm:py-4 flex items-center justify-between gap-4 sm:block">
        <dt className="text-[13px] text-brand-muted">{item.label}</dt>
        <dd title={item.title} className={`sm:mt-1 font-display text-[22px] sm:text-[26px] leading-tight font-bold tabular-nums ${TONE[item.tone ?? 'default']}`}>
          {item.value}
          {item.suffix && <span className="text-[14px] sm:text-[15px] font-semibold text-brand-muted">{item.suffix}</span>}
        </dd>
      </div>
    ))}
  </dl>
);
