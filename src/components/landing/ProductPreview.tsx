import React, { useEffect, useMemo, useRef } from 'react';
import { motion, useAnimate, useInView, useReducedMotion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { AnimatedNumber } from './AnimatedNumber';
import { CHANNELS, CHANNEL_ORDER, type ChannelKey } from './channels';
import { toChannel, toDemoOrders } from './demoOrders';
import { formatCount, formatMillions, formatVnd } from '../../utils/format';
import { useDemoOrderFeed, type DemoOrderInput, type DemoTotals } from '../../hooks/useDemoOrderFeed';
import { slotBoolean, slotNumber, slotString, useSlot } from '../../hooks/useSlot';
import { EText } from '../site/Editable';
import { LiveFeedList } from '../shared/LiveFeedList';
import { HERO_ORDERS_DEFAULTS, HERO_ORDERS_META } from '../../config/sharedSlots';
import { CHANNEL_OPTIONS } from '../../config/siteDefaults';

const CONNECTOR_Y: Record<ChannelKey, number> = { shopee: 50, tiktok: 150, web: 250 };
const ORDER_ROWS = 4;
const PULSE_EASE = [0.22, 1, 0.36, 1] as const;

interface ChannelNodeProps {
  channel: ChannelKey;
  count: number;
  isActive: boolean;
  pulseKey: number | null;
}

const ChannelNode: React.FC<ChannelNodeProps> = ({ channel, count, isActive, pulseKey }) => {
  const [scope, animate] = useAnimate<HTMLLIElement>();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (pulseKey === null || reduceMotion || !scope.current) return;
    const controls = animate(scope.current, { scale: [1, 1.05, 1] }, { duration: 0.5, ease: PULSE_EASE });
    return () => controls.stop();
  }, [pulseKey, reduceMotion, animate, scope]);

  return (
    <li
      ref={scope}
      className={`flex-1 sm:flex-none rounded-[14px] border bg-white px-3 py-2.5 transition-colors duration-500 ${
        isActive ? 'border-brand-ink' : 'border-brand-line'
      }`}
    >
      <span className="flex items-center gap-1.5 text-[12px] font-semibold text-brand-ink">
        <span className={`w-2 h-2 rounded-full ${CHANNELS[channel].dotClass}`} aria-hidden="true" />
        <span className="truncate">{CHANNELS[channel].label}</span>
      </span>
      <span className="mt-0.5 block text-[11px] text-brand-muted tabular-nums">{formatCount(count)} đơn</span>
    </li>
  );
};

interface PreviewStats {
  title: string;
  syncLabel: string;
  counts: Record<ChannelKey, number>;
  totals: DemoTotals;
}

interface PreviewBodyProps {
  feed: DemoOrderInput[];
  stats: PreviewStats;
  statsBind: Record<string, string>;
  ordersBind: Record<string, string>;
}

const PreviewBody: React.FC<PreviewBodyProps> = ({ feed, stats, statsBind, ordersBind }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(rootRef, { margin: '-80px 0px' });
  const { orders, counts, totals, latest } = useDemoOrderFeed({
    feed,
    isActive: isInView,
    visible: ORDER_ROWS,
    initialCounts: stats.counts,
    initialTotals: stats.totals,
  });
  const active = latest ? { channel: latest.channel, key: latest.id } : null;

  return (
    <div ref={rootRef} className="grid grid-cols-1 sm:grid-cols-[128px_44px_minmax(0,1fr)] gap-3 sm:gap-0 items-stretch">
      <ul className="flex sm:flex-col justify-between gap-2 sm:py-6" aria-label="Kênh bán hàng" {...statsBind}>
        {CHANNEL_ORDER.map((key) => {
          const isActive = active?.channel === key;
          return <ChannelNode key={key} channel={key} count={counts[key]} isActive={isActive} pulseKey={isActive && active ? active.key : null} />;
        })}
      </ul>

      <svg className="hidden sm:block w-full h-full" viewBox="0 0 44 300" preserveAspectRatio="none" aria-hidden="true">
        {CHANNEL_ORDER.map((key) => {
          const y = CONNECTOR_Y[key];
          const d = `M0 ${y} C 26 ${y}, 18 150, 44 150`;
          const isActive = active?.channel === key;
          return (
            <g key={key}>
              <path d={d} fill="none" stroke="#C9B497" strokeWidth="1.5" vectorEffect="non-scaling-stroke" className="brand-flow-line" />
              <path
                d={d}
                fill="none"
                stroke={CHANNELS[key].color}
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
                style={{ opacity: isActive ? 1 : 0, transition: 'opacity 600ms ease' }}
              />
            </g>
          );
        })}
      </svg>

      <div className="rounded-[22px] border border-brand-line bg-white shadow-[0_30px_70px_-35px_rgba(20,20,20,0.45)] overflow-hidden">
        <div {...statsBind}>
          <div className="flex items-center justify-between px-5 pt-4 pb-3">
            <span className="text-[13px] font-semibold text-brand-ink">{stats.title}</span>
            <span className="flex items-center gap-1.5 text-[11px] font-medium text-success">
              <span className="relative flex w-2 h-2">
                <span className="absolute inset-0 rounded-full bg-success opacity-60 motion-safe:animate-ping" />
                <span className="relative w-2 h-2 rounded-full bg-success" />
              </span>
              {stats.syncLabel}
            </span>
          </div>
          <dl className="grid grid-cols-3 gap-3 px-5 pb-4">
            <div>
              <dt className="text-[11px] text-brand-muted">Đơn hàng</dt>
              <dd className="mt-0.5 font-display font-extrabold text-[20px] tabular-nums whitespace-nowrap text-brand-ink">
                <AnimatedNumber value={totals.orders} from={Math.round(stats.totals.orders * 0.96)} format={formatCount} duration={0.8} />
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-brand-muted">Doanh thu</dt>
              <dd className="mt-0.5 font-display font-extrabold text-[20px] tabular-nums whitespace-nowrap text-brand-ink">
                <AnimatedNumber value={totals.gmv} from={stats.totals.gmv * 0.93} format={formatMillions} duration={0.8} />
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-brand-muted">Lãi ròng</dt>
              <dd className="mt-0.5 font-display font-extrabold text-[20px] tabular-nums whitespace-nowrap text-brand-accent">
                <AnimatedNumber value={totals.profit} from={stats.totals.profit * 0.87} format={formatMillions} duration={0.8} />
              </dd>
            </div>
          </dl>
        </div>
        <LiveFeedList
          items={orders}
          bind={ordersBind}
          className="h-[224px] border-t border-brand-line bg-brand-paper/60 px-3 py-2"
          itemClassName="flex h-[52px] items-center gap-3 rounded-[12px] px-2.5"
          renderItem={(order) => (
            <>
              <span className={`w-2 h-2 rounded-full shrink-0 ${CHANNELS[order.channel].dotClass}`} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-brand-ink">{order.product}</span>
                <span className="block text-[11px] text-brand-muted">{CHANNELS[order.channel].label}</span>
              </span>
              <span className="text-right">
                <span className="block text-[13px] font-semibold tabular-nums whitespace-nowrap text-brand-ink">{formatVnd(order.amount)}</span>
                <span className="block text-[11px] tabular-nums whitespace-nowrap text-success">lãi {formatVnd(order.profit)}</span>
              </span>
            </>
          )}
        />
      </div>
    </div>
  );
};

export const ProductPreview: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const statsSlot = useSlot(
    'hero.stats',
    {
      label: 'Số liệu tổng của bảng minh hoạ',
      kind: 'fields',
      fields: [
        { key: 'title', label: 'Tiêu đề bảng', type: 'text' },
        { key: 'syncLabel', label: 'Trạng thái', type: 'text' },
        { key: 'orders', label: 'Số đơn ban đầu', type: 'number', min: 0 },
        { key: 'gmv', label: 'Doanh thu ban đầu (₫)', type: 'number', min: 0 },
        { key: 'profit', label: 'Lãi ròng ban đầu (₫)', type: 'number' },
        { key: 'shopee', label: 'Số đơn Shopee', type: 'number', min: 0 },
        { key: 'tiktok', label: 'Số đơn TikTok Shop', type: 'number', min: 0 },
        { key: 'web', label: 'Số đơn Website', type: 'number', min: 0 },
      ],
    },
    {
      data: {
        title: 'Hôm nay, tất cả kênh',
        syncLabel: 'Dữ liệu cập nhật hôm nay',
        orders: 4286,
        gmv: 842_600_000,
        profit: 126_400_000,
        shopee: 2186,
        tiktok: 1629,
        web: 471,
      },
    }
  );
  const ordersSlot = useSlot('hero.orders', HERO_ORDERS_META, HERO_ORDERS_DEFAULTS);
  const tipSlot = useSlot(
    'hero.aiTip',
    {
      label: 'Gợi ý của trợ lý AI',
      kind: 'fields',
      styles: ['backgroundColor', 'color'],
      fields: [
        { key: 'title', label: 'Tiêu đề', type: 'text' },
        { key: 'text', label: 'Nội dung', type: 'textarea' },
      ],
    },
    { data: { title: 'Trợ lý 22.11 AI', text: 'Máy xay mini đang lãi 9%. Bán 517.000₫ để đạt lãi 20% mỗi đơn.' } }
  );

  const ordersKey = JSON.stringify(ordersSlot.items);
  const feed = useMemo(() => toDemoOrders(JSON.parse(ordersKey) as typeof ordersSlot.items), [ordersKey]);
  const data = statsSlot.data;
  const stats: PreviewStats = {
    title: slotString(data, 'title'),
    syncLabel: slotString(data, 'syncLabel'),
    counts: { shopee: slotNumber(data, 'shopee'), tiktok: slotNumber(data, 'tiktok'), web: slotNumber(data, 'web') },
    totals: { orders: slotNumber(data, 'orders'), gmv: slotNumber(data, 'gmv'), profit: slotNumber(data, 'profit') },
  };
  const bodyKey = `${ordersKey}|${JSON.stringify(stats)}`;

  return (
    <figure className="relative">
      <PreviewBody key={bodyKey} feed={feed} stats={stats} statsBind={statsSlot.bind} ordersBind={ordersSlot.bind} />

      {tipSlot.shouldRender && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.5 }}
          className="relative sm:absolute sm:-bottom-7 sm:left-6 mt-3 sm:mt-0 max-w-[330px] rounded-[16px] bg-brand-ink text-brand-paper px-4 py-3 shadow-[0_18px_40px_-20px_rgba(20,20,20,0.7)]"
          style={tipSlot.style}
          {...tipSlot.bind}
        >
          <p className="flex items-center gap-1.5 text-[12px] font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-brand-kraft" aria-hidden="true" />
            {tipSlot.fill(slotString(tipSlot.data, 'title'))}
          </p>
          <p className="mt-1 text-[13px] leading-[1.5] opacity-90">{tipSlot.fill(slotString(tipSlot.data, 'text'))}</p>
        </motion.div>
      )}
      <EText
        as="figcaption"
        slot="hero.previewCaption"
        label="Ghi chú số liệu minh hoạ"
        text="Số liệu minh hoạ"
        className="mt-3 sm:mt-10 text-[12px] text-brand-muted text-right"
      />
    </figure>
  );
};

export const CHANNEL_SPLIT_META = {
  label: 'Doanh thu theo kênh',
  kind: 'list' as const,
  itemLabel: 'Kênh',
  maxItems: 3,
  fields: [
    { key: 'channel', label: 'Kênh', type: 'select' as const, options: CHANNEL_OPTIONS },
    { key: 'value', label: 'Doanh thu (₫)', type: 'number' as const, min: 0 },
    { key: 'share', label: 'Tỷ trọng (%)', type: 'number' as const, min: 0, max: 100 },
  ],
};

const CHANNEL_SPLIT_DEFAULTS = {
  items: [
    { channel: 'shopee', value: 428_200_000, share: 51 },
    { channel: 'tiktok', value: 317_800_000, share: 38 },
    { channel: 'web', value: 96_600_000, share: 11 },
  ],
};

export const ChannelSplit: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '0px 0px -15% 0px' });
  const reduceMotion = useReducedMotion();
  const slot = useSlot('features.channelSplit', CHANNEL_SPLIT_META, CHANNEL_SPLIT_DEFAULTS);
  const rows = slot.items.map((item) => ({
    key: toChannel(slotString(item, 'channel', 'shopee')),
    value: slotNumber(item, 'value'),
    share: Math.max(0, Math.min(100, slotNumber(item, 'share'))),
  }));
  const label = rows.map((row) => `${CHANNELS[row.key].label} ${row.share}%`).join(', ');
  if (!slot.shouldRender) return null;
  return (
    <div ref={ref} {...slot.bind}>
      <div className="flex h-3.5 w-full overflow-hidden rounded-full gap-1 bg-brand-sand" role="img" aria-label={`Tỷ trọng doanh thu: ${label}`}>
        {rows.map((row, index) => (
          <motion.span
            key={`${row.key}-${index}`}
            className={`${CHANNELS[row.key].dotClass} h-full rounded-full`}
            initial={reduceMotion ? false : { width: 0 }}
            animate={isInView ? { width: `${row.share}%` } : undefined}
            style={reduceMotion ? { width: `${row.share}%` } : undefined}
            transition={{ duration: 0.9, delay: 0.15 * index, ease: [0.22, 1, 0.36, 1] }}
          />
        ))}
      </div>
      <ul className="mt-5 grid grid-cols-3 gap-3">
        {rows.map((row, index) => (
          <li key={`${row.key}-${index}`} className="min-w-0">
            <span className="flex items-center gap-1.5 text-[12px] text-brand-muted">
              <span className={`w-2 h-2 rounded-full shrink-0 ${CHANNELS[row.key].dotClass}`} aria-hidden="true" />
              <span className="truncate">{CHANNELS[row.key].label}</span>
            </span>
            <span className="mt-1 block font-display font-extrabold text-[22px] tabular-nums text-brand-ink">
              <AnimatedNumber value={row.value} format={formatMillions} />
            </span>
            <span className="block text-[12px] tabular-nums text-brand-muted">{row.share}% doanh thu</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export function useStockSlot() {
  return useSlot(
    'features.stock',
    {
      label: 'Danh sách tồn kho minh hoạ',
      kind: 'list',
      itemLabel: 'Sản phẩm',
      maxItems: 6,
      fields: [
        { key: 'product', label: 'Tên sản phẩm', type: 'text' },
        { key: 'left', label: 'Số lượng còn', type: 'number', min: 0 },
        { key: 'low', label: 'Đánh dấu sắp hết', type: 'toggle' },
      ],
    },
    {
      items: [
        { product: 'Bình giữ nhiệt 900ml', left: 76, low: true },
        { product: 'Máy xay mini', left: 412, low: false },
        { product: 'Set hộp quà Tết', left: 138, low: false },
      ],
    }
  );
}

export const stockRows = (items: ReturnType<typeof useStockSlot>['items']) =>
  items.map((item) => ({ product: slotString(item, 'product'), left: slotNumber(item, 'left'), low: slotBoolean(item, 'low') }));
