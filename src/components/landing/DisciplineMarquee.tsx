import React, { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { slotString, useSlot } from '../../hooks/useSlot';
import type { SlotRecord } from '../../types/site';

interface RowProps {
  items: string[];
  hidden?: boolean;
  textClass: string;
  dotClass: string;
}

const Row: React.FC<RowProps> = ({ items, hidden, textClass, dotClass }) => (
  <ul className="flex shrink-0 items-center" aria-hidden={hidden ? 'true' : undefined}>
    {items.map((item, index) => (
      <li key={`${item}-${index}`} className="flex items-center">
        <span className={`font-display font-extrabold leading-none whitespace-nowrap ${textClass}`}>{item}</span>
        <span className={`shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
      </li>
    ))}
  </ul>
);

function texts(items: SlotRecord[]): string[] {
  return items.map((item) => slotString(item, 'text')).filter((text) => text.trim().length > 0);
}

const TEXT_FIELDS = [{ key: 'text', label: 'Chữ', type: 'text' as const }];

export const DisciplineMarquee: React.FC = () => {
  const [paused, setPaused] = useState(false);
  const primary = useSlot(
    'marquee',
    { label: 'Dải chữ chạy, băng đen', kind: 'list', itemLabel: 'Chữ', maxItems: 16, styles: ['backgroundColor', 'color'], fields: TEXT_FIELDS },
    { items: BRAND.disciplines.map((text) => ({ text })) }
  );
  const secondary = useSlot(
    'marquee.secondary',
    { label: 'Dải chữ chạy, băng đỏ', kind: 'list', itemLabel: 'Chữ', maxItems: 16, styles: ['backgroundColor', 'color'], fields: TEXT_FIELDS },
    {
      items: [
        { text: 'Set up gian hàng' },
        { text: 'Sản xuất nội dung' },
        { text: 'Livestream bán hàng' },
        { text: 'Chạy quảng cáo' },
        { text: 'Đào tạo vận hành' },
        { text: 'Sẵn sàng mùa sale' },
      ],
    }
  );
  const primaryItems = texts(primary.items);
  const secondaryItems = texts(secondary.items);
  if ((!primary.shouldRender || primaryItems.length === 0) && (!secondary.shouldRender || secondaryItems.length === 0)) return null;

  return (
    <section
      aria-label="Lĩnh vực và dịch vụ của 22.11 Creative"
      data-paused={paused ? 'true' : 'false'}
      className="brand-marquee relative overflow-clip pt-14 pb-16 sm:pt-20 sm:pb-20"
    >
      {primary.shouldRender && primaryItems.length > 0 && (
        <div
          className="relative z-[1] w-[112%] -ml-[6%] -rotate-[2deg] bg-brand-ink text-brand-paper py-5 sm:py-7 shadow-[0_20px_40px_-24px_rgba(20,20,20,0.7)]"
          style={primary.style}
          {...primary.bind}
        >
          <div className="brand-marquee-track flex w-max">
            <Row items={primaryItems} textClass="text-[40px] sm:text-[68px] tracking-[-0.03em] px-6 sm:px-9" dotClass="w-3 h-3 sm:w-4 sm:h-4 bg-brand-red" />
            <Row items={primaryItems} hidden textClass="text-[40px] sm:text-[68px] tracking-[-0.03em] px-6 sm:px-9" dotClass="w-3 h-3 sm:w-4 sm:h-4 bg-brand-red" />
          </div>
        </div>
      )}
      {secondary.shouldRender && secondaryItems.length > 0 && (
        <div
          className="relative w-[112%] -ml-[6%] -rotate-[2deg] bg-brand-accent text-brand-paper py-3 sm:py-4"
          style={secondary.style}
          {...secondary.bind}
        >
          <div className="brand-marquee-track brand-marquee-track--reverse flex w-max">
            <Row items={secondaryItems} textClass="text-[20px] sm:text-[28px] tracking-[-0.01em] px-5 sm:px-7" dotClass="w-2 h-2 bg-brand-paper/70" />
            <Row items={secondaryItems} hidden textClass="text-[20px] sm:text-[28px] tracking-[-0.01em] px-5 sm:px-7" dotClass="w-2 h-2 bg-brand-paper/70" />
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-pressed={paused}
        aria-label={paused ? 'Cho chữ chạy tiếp' : 'Tạm dừng chữ chạy'}
        className="absolute z-[2] left-4 sm:left-6 bottom-3 sm:bottom-4 inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-brand-paper/90 border border-brand-line text-[12px] font-medium text-brand-ink shadow-sm hover:bg-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
      >
        {paused ? <Play className="w-3.5 h-3.5" aria-hidden="true" /> : <Pause className="w-3.5 h-3.5" aria-hidden="true" />}
        {paused ? 'Chạy tiếp' : 'Tạm dừng'}
      </button>
    </section>
  );
};
