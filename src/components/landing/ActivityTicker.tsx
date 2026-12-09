import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { BadgePercent, Megaphone, PackageOpen, RefreshCw, ShoppingBag, Sparkles, type LucideIcon } from 'lucide-react';
import { slotString, useSlot } from '../../hooks/useSlot';
import { EText } from '../site/Editable';

type ActivityType = 'order' | 'stock' | 'ai' | 'price' | 'ads' | 'sync';

const ACTIVITY_STYLE: Record<ActivityType, { Icon: LucideIcon; tone: string }> = {
  order: { Icon: ShoppingBag, tone: 'bg-[#1F6F43] text-white' },
  stock: { Icon: PackageOpen, tone: 'bg-brand-accent text-white' },
  ai: { Icon: Sparkles, tone: 'bg-brand-paper text-brand-ink' },
  price: { Icon: BadgePercent, tone: 'bg-brand-kraft text-brand-ink' },
  ads: { Icon: Megaphone, tone: 'bg-[#2563EB] text-white' },
  sync: { Icon: RefreshCw, tone: 'bg-white/15 text-brand-paper' },
};

const ACTIVITY_OPTIONS = [
  { value: 'order', label: 'Đơn hàng' },
  { value: 'stock', label: 'Tồn kho' },
  { value: 'ai', label: 'Trợ lý AI' },
  { value: 'price', label: 'Giá và lãi' },
  { value: 'ads', label: 'Quảng cáo' },
  { value: 'sync', label: 'Đồng bộ' },
];

const TIME_LABELS = ['Vừa xong', '2 phút trước', '5 phút trước', '9 phút trước'];
const VISIBLE = 4;
const TICK_MS = 2800;

interface Activity {
  id: number;
  type: ActivityType;
  title: string;
  meta: string;
}

function toType(value: string): ActivityType {
  return value in ACTIVITY_STYLE ? (value as ActivityType) : 'order';
}

export const ActivityTicker: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { margin: '-60px 0px' });
  const reduceMotion = useReducedMotion();
  const slot = useSlot(
    'features.activity',
    {
      label: 'Bảng tin hoạt động minh hoạ',
      kind: 'list',
      itemLabel: 'Tin',
      maxItems: 12,
      styles: ['backgroundColor', 'color'],
      fields: [
        { key: 'type', label: 'Loại tin', type: 'select', options: ACTIVITY_OPTIONS },
        { key: 'title', label: 'Nội dung', type: 'text' },
        { key: 'meta', label: 'Dòng phụ', type: 'text' },
      ],
    },
    {
      items: [
        { type: 'order', title: 'Đơn mới 420.000₫ từ Shopee', meta: 'Máy xay mini' },
        { type: 'stock', title: 'Bình giữ nhiệt 900ml còn 76 sản phẩm', meta: 'Nên nhập thêm trước Tết' },
        { type: 'ai', title: 'Trợ lý AI tìm thấy 1 cụm từ dễ bị từ chối', meta: 'Mô tả trên TikTok Shop' },
        { type: 'price', title: 'Máy xay mini đang lãi 9% mỗi đơn', meta: 'Giá gợi ý 517.000₫ để lãi 20%' },
        { type: 'ads', title: 'Quảng cáo TikTok Shop đạt ROAS 6,84', meta: 'Chiến dịch Set hộp quà Tết' },
        { type: 'sync', title: 'Đã đồng bộ 128 sản phẩm từ Website', meta: 'Tồn kho cập nhật cho cả ba kênh' },
        { type: 'order', title: 'Đơn mới 650.000₫ từ Website', meta: 'Set hộp quà Tết' },
      ],
    }
  );

  const itemsKey = JSON.stringify(slot.items);
  const feed = useMemo(
    () =>
      (JSON.parse(itemsKey) as typeof slot.items)
        .map((item) => ({ type: toType(slotString(item, 'type', 'order')), title: slotString(item, 'title'), meta: slotString(item, 'meta') }))
        .filter((item) => item.title.trim().length > 0),
    [itemsKey]
  );

  const [list, setList] = useState<Activity[]>(() => feed.slice(0, VISIBLE).map((item, index) => ({ ...item, id: -index - 1 })));
  const cursor = useRef(0);

  useEffect(() => {
    cursor.current = Math.min(VISIBLE, feed.length);
    setList(feed.slice(0, VISIBLE).map((item, index) => ({ ...item, id: -index - 1 })));
  }, [feed]);

  useEffect(() => {
    if (!isInView || feed.length <= VISIBLE) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const next = feed[cursor.current % feed.length];
      const entry: Activity = { ...next, id: cursor.current };
      cursor.current += 1;
      setList((current) => [entry, ...current].slice(0, VISIBLE));
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [isInView, feed]);

  if (!slot.shouldRender) return null;

  return (
    <div
      ref={ref}
      className="relative rounded-[28px] bg-brand-ink text-brand-paper p-5 sm:p-6 shadow-[0_40px_80px_-40px_rgba(20,20,20,0.8)] overflow-hidden"
      style={slot.style}
      {...slot.bind}
    >
      <div aria-hidden="true" className="absolute -right-24 -top-24 w-64 h-64 rounded-full bg-brand-red/30 blur-[80px]" />
      <div className="relative flex items-center justify-between gap-3">
        <EText as="p" slot="features.activity.title" label="Tiêu đề bảng tin" text="Hôm nay ở cửa hàng của bạn" className="text-[14px] font-semibold" />
        <span className="relative flex w-2.5 h-2.5" aria-hidden="true">
          <span className="absolute inset-0 rounded-full bg-[#3DDC84] opacity-60 motion-safe:animate-ping" />
          <span className="relative w-2.5 h-2.5 rounded-full bg-[#3DDC84]" />
        </span>
      </div>
      <ul className="relative mt-4 flex flex-col gap-2 min-h-[300px]" aria-live="off">
        <AnimatePresence initial={false}>
          {list.map((item, index) => {
            const { Icon, tone } = ACTIVITY_STYLE[item.type];
            return (
              <motion.li
                key={item.id}
                layout={!reduceMotion}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -16, scale: 0.97 }}
                animate={{ opacity: index === VISIBLE - 1 ? 0.55 : 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
                transition={reduceMotion ? { duration: 0.4 } : { type: 'spring', stiffness: 380, damping: 32 }}
                className="flex items-start gap-3 rounded-[16px] bg-white/[0.07] border border-white/10 px-3.5 py-3"
              >
                <span className={`flex w-9 h-9 shrink-0 items-center justify-center rounded-full ${tone}`}>
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-medium leading-snug">{item.title}</span>
                  <span className="mt-0.5 block text-[12px] opacity-60">{item.meta}</span>
                </span>
                <span className="shrink-0 pt-0.5 text-[11px] opacity-50 tabular-nums">{TIME_LABELS[index] ?? ''}</span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      <p className="relative mt-3 text-right text-[11px] opacity-50">Số liệu minh hoạ</p>
    </div>
  );
};
