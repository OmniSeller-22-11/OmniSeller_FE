import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../hooks/useAuth';
import { reportApi, type ReportSummaryDto, type DailyBreakdownDto } from '../api/reportApi';
import { productApi } from '../api/productApi';
import { useWorkspaceSignals } from '../contexts/WorkspaceSignalsContext';
import { Button, PageContainer, SectionCard, Skeleton, Sparkline } from '../components/ui';
import { ReminderList } from '../components/ai/ReminderList';
import { useReminderActions } from '../hooks/useReminderActions';
import { RevenueChart } from '../components/overview/RevenueChart';
import { ChannelMark } from '../components/shared/ChannelMark';
import { CHANNELS, CONNECTION_TONE_CLASSES, channelMeta, connectionMeta, hasSyncProblem, type ChannelKey } from '../config/channels';
import { formatCount, formatRelativeTime, formatVnd, formatVndCompact, percentChange } from '../utils/format';

function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 11) return 'Chào buổi sáng';
  if (hour < 14) return 'Chào buổi trưa';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

function sum(rows: DailyBreakdownDto[], key: 'gmv' | 'orders' | 'netProfit'): number {
  return rows.reduce((total, row) => total + (row[key] ?? 0), 0);
}

interface TrendProps {
  value: number | null;
  onInk?: boolean;
}

const Trend: React.FC<TrendProps> = ({ value, onInk = false }) => {
  if (value === null) return <span className={`text-[12px] ${onInk ? 'text-brand-paper/55' : 'text-brand-muted'}`}>Chưa đủ dữ liệu so sánh</span>;
  const rounded = Math.round(value);
  const up = rounded > 0;
  const flat = rounded === 0;
  const color = flat
    ? onInk ? 'text-brand-paper/70' : 'text-brand-muted'
    : up
      ? onInk ? 'text-[#9FD9B0]' : 'text-success'
      : onInk ? 'text-[#F2A49E]' : 'text-brand-accent';
  return (
    <span className={`inline-flex items-center gap-1 text-[12px] font-semibold ${color}`}>
      <span className="material-symbols-outlined text-[16px]">{flat ? 'trending_flat' : up ? 'trending_up' : 'trending_down'}</span>
      {flat ? 'Không đổi' : `${up ? '+' : ''}${rounded}%`}
      <span className={`font-normal ${onInk ? 'text-brand-paper/55' : 'text-brand-muted'}`}>so với 7 ngày trước</span>
    </span>
  );
};

export const OverviewScreen: React.FC = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { workspace, user } = useAuth();
  const { shops, openReminders, subscription, loaded: signalsLoaded } = useWorkspaceSignals();
  const { dismissingId, openingId, dismiss, snooze, act } = useReminderActions();
  const [summary, setSummary] = useState<ReportSummaryDto | null>(null);
  const [daily, setDaily] = useState<DailyBreakdownDto[]>([]);
  const [productCount, setProductCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [now] = useState(() => new Date());

  useEffect(() => {
    if (!workspace) return;
    let active = true;
    setLoading(true);
    Promise.allSettled([
      reportApi.getReportSummary(workspace.id).then((res) => active && setSummary(res.data.data)),
      reportApi.getDailyBreakdown(workspace.id, 14).then((res) => active && setDaily(res.data.data ?? [])),
      productApi.getProducts(workspace.id, 0, 1).then((res) => active && setProductCount(res.data.data.totalElements)),
    ]).finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [workspace]);

  const trends = useMemo(() => {
    const recent = daily.slice(-7);
    const previous = daily.slice(-14, -7);
    const hasPrevious = previous.length === 7 && sum(previous, 'orders') > 0;
    return {
      gmv: hasPrevious ? percentChange(sum(recent, 'gmv'), sum(previous, 'gmv')) : null,
      orders: hasPrevious ? percentChange(sum(recent, 'orders'), sum(previous, 'orders')) : null,
      profit: hasPrevious ? percentChange(sum(recent, 'netProfit'), sum(previous, 'netProfit')) : null,
      gmv14: sum(daily, 'gmv'),
      profit14: sum(daily, 'netProfit'),
      orders14: sum(daily, 'orders'),
    };
  }, [daily]);

  const channelMix = useMemo(() => {
    const totals = new Map<ChannelKey, number>();
    shops.forEach((shop) => {
      const key = channelMeta(shop.channel).key;
      totals.set(key, (totals.get(key) ?? 0) + (shop.productCount ?? 0));
    });
    const total = Array.from(totals.values()).reduce((a, b) => a + b, 0);
    return {
      total,
      rows: (Object.keys(CHANNELS) as ChannelKey[])
        .map((key) => ({ meta: CHANNELS[key], value: totals.get(key) ?? 0 }))
        .filter((row) => row.value > 0),
    };
  }, [shops]);

  const firstName = (user?.name ?? '').trim().split(/\s+/).pop() || 'bạn';
  const aiUsed = subscription?.aiUsedCount ?? 0;
  const aiQuota = subscription?.aiQuotaMonthly ?? 0;
  const resetDate = subscription?.aiQuotaResetDate
    ? new Date(subscription.aiQuotaResetDate).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
    : null;
  const connectedShops = shops.filter((shop) => shop.connectionStatus === 'connected' || shop.connectionStatus === 'syncing').length;
  const attentionShops = shops.filter((shop) => hasSyncProblem(shop.connectionStatus)).length;

  const setupSteps = [
    { label: 'Kết nối gian hàng đầu tiên', hint: 'Shopee, TikTok Shop hoặc website', done: shops.length > 0, cta: 'Kết nối', path: '/stores' },
    { label: 'Đưa sản phẩm về một nơi', hint: 'Nhập file từ Seller Center hoặc thêm tay', done: (productCount ?? 0) > 0, cta: 'Thêm sản phẩm', path: '/products' },
    { label: 'Thử Trợ lý AI một lần', hint: 'Viết lại mô tả, kiểm tra từ khóa', done: aiUsed > 0, cta: 'Mở Trợ lý AI', path: '/ai-tasks' },
  ];
  const setupDone = setupSteps.filter((step) => step.done).length;
  const showSetup = signalsLoaded && !loading && setupDone < setupSteps.length;
  const hasSales = trends.orders14 > 0 || (summary?.totalOrders ?? 0) > 0;

  const todayLabel = now.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric' });
  const statusLine = shops.length === 0
    ? 'Chưa kết nối gian hàng nào'
    : attentionShops > 0
      ? `${connectedShops}/${shops.length} gian hàng hoạt động, ${attentionShops} cần bạn xử lý`
      : `${connectedShops} gian hàng đã kết nối`;

  const recent7 = daily.slice(-7);
  const kpis = [
    {
      label: 'Lãi sau phí 7 ngày',
      value: formatVndCompact(sum(recent7, 'netProfit')),
      full: `${formatVnd(sum(recent7, 'netProfit'))}, đã trừ giá vốn và phí sàn, chưa trừ quảng cáo`,
      trend: trends.profit,
      spark: daily.map((d) => d.netProfit),
      color: 'var(--color-success)',
      negative: sum(recent7, 'netProfit') < 0,
      link: null as null | { label: string; path: string },
    },
    {
      label: 'Đơn hàng 7 ngày',
      value: formatCount(sum(recent7, 'orders')),
      full: '',
      trend: trends.orders,
      spark: daily.map((d) => d.orders),
      color: '#141414',
      negative: false,
      link: null,
    },
    {
      label: 'ROAS trung bình',
      value: summary?.avgRoas ? `${summary.avgRoas.toFixed(2).replace('.', ',')}x` : '—',
      full: summary?.avgRoas ? 'Doanh thu trên mỗi đồng quảng cáo, 30 ngày gần nhất' : 'Chưa có số liệu quảng cáo 30 ngày gần nhất',
      trend: null,
      spark: [],
      color: '#A3201B',
      negative: false,
      link: { label: 'Xem chiến dịch quảng cáo', path: '/ads' },
    },
  ];

  const enter = (delay: number) =>
    reduceMotion
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.2 } }
      : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] as const } };

  return (
    <PageContainer>
      <motion.div {...enter(0)} className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[14px] text-brand-muted first-letter:uppercase">{todayLabel}</p>
          <h1 className="mt-1 font-display text-[clamp(28px,3vw,40px)] leading-[1.05] font-extrabold tracking-[-0.035em] text-brand-ink">
            {greeting(now)}, {firstName}.
          </h1>
          <p className="mt-2 flex items-center gap-2 text-[15px] text-brand-muted">
            <span className={`w-2 h-2 rounded-full ${shops.length === 0 ? 'bg-brand-muted' : attentionShops > 0 ? 'bg-[#D08A1E]' : 'bg-success'}`} />
            {signalsLoaded ? statusLine : 'Đang tải trạng thái gian hàng'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => navigate('/report')} leftIcon={<span className="material-symbols-outlined text-[19px]">monitoring</span>}>
            Xem báo cáo
          </Button>
          <Button onClick={() => navigate('/ai-tasks')} leftIcon={<span className="material-symbols-outlined text-[19px]">auto_awesome</span>}>
            Hỏi Trợ lý AI
          </Button>
        </div>
      </motion.div>

      {showSetup && (
        <motion.section {...enter(0.05)} aria-labelledby="setup-title" className="rounded-[24px] border border-brand-line bg-brand-sand/55 p-5 sm:p-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="setup-title" className="font-display text-[20px] font-bold tracking-[-0.02em] text-brand-ink">
              Còn {setupSteps.length - setupDone} bước để 22.11 chạy hết công suất
            </h2>
            <span className="text-[13px] font-medium text-brand-muted tabular-nums">
              {setupDone}/{setupSteps.length} hoàn tất
            </span>
          </div>
          <div className="mt-3 h-1.5 rounded-full bg-white overflow-hidden" aria-hidden="true">
            <motion.div
              className="h-full rounded-full bg-brand-ink"
              initial={{ width: 0 }}
              animate={{ width: `${(setupDone / setupSteps.length) * 100}%` }}
              transition={{ duration: reduceMotion ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <ol className="mt-5 grid gap-3 md:grid-cols-3">
            {setupSteps.map((step, index) => (
              <li
                key={step.label}
                className={`flex items-start gap-3 rounded-[18px] p-4 border ${step.done ? 'bg-white/50 border-transparent' : 'bg-white border-brand-line'}`}
              >
                <span
                  className={`mt-0.5 w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-[13px] font-bold ${
                    step.done ? 'bg-success text-white' : 'bg-brand-ink text-brand-paper'
                  }`}
                >
                  {step.done ? <span className="material-symbols-outlined text-[17px]">check</span> : index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-[14px] font-semibold ${step.done ? 'text-brand-muted line-through decoration-brand-muted/40' : 'text-brand-ink'}`}>{step.label}</span>
                  <span className="block text-[13px] text-brand-muted">{step.hint}</span>
                  {!step.done && (
                    <button
                      type="button"
                      onClick={() => navigate(step.path)}
                      className="mt-2.5 inline-flex items-center gap-1 text-[13px] font-semibold text-brand-accent hover:text-brand-accent-hover cursor-pointer"
                    >
                      {step.cta}
                      <span className="material-symbols-outlined text-[17px]">arrow_forward</span>
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </motion.section>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <motion.section
          {...enter(0.08)}
          aria-labelledby="revenue-title"
          className="xl:col-span-8 relative overflow-hidden rounded-[26px] bg-brand-ink text-brand-paper p-5 sm:p-7"
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(248,243,235,0.06)_1px,transparent_1px)] [background-size:22px_22px]" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 w-80 h-80 rounded-full bg-brand-accent/30 blur-[100px]" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 id="revenue-title" className="text-[14px] text-brand-paper/70">Doanh thu 14 ngày qua</h2>
              {loading ? (
                <Skeleton tone="ink" className="mt-2 h-11 w-52" />
              ) : (
                <p className="mt-1 font-display text-[clamp(34px,4vw,48px)] leading-none font-extrabold tracking-[-0.04em] tabular-nums" title={formatVnd(trends.gmv14)}>
                  {formatVndCompact(trends.gmv14)}
                </p>
              )}
              <div className="mt-2.5">{!loading && <Trend value={trends.gmv} onInk />}</div>
            </div>
            <dl className="flex gap-6 sm:text-right">
              <div>
                <dt className="text-[12px] text-brand-paper/60">Lợi nhuận</dt>
                <dd className={`mt-0.5 font-display text-[22px] font-bold tabular-nums ${trends.profit14 < 0 ? 'text-[#F2A49E]' : ''}`}>{loading ? '—' : formatVndCompact(trends.profit14)}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-brand-paper/60">Đơn hàng</dt>
                <dd className="mt-0.5 font-display text-[22px] font-bold tabular-nums">{loading ? '—' : formatCount(trends.orders14)}</dd>
              </div>
            </dl>
          </div>
          <div className="relative mt-6">
            {loading ? (
              <Skeleton tone="ink" className="h-[240px] w-full rounded-[16px]" />
            ) : daily.length > 1 && hasSales ? (
              <>
                <RevenueChart data={daily} />
                <div className="mt-3 flex items-center gap-5 text-[12px] text-brand-paper/65">
                  <span className="flex items-center gap-2"><span className="w-4 h-[3px] rounded-full bg-brand-kraft" />Doanh thu</span>
                  <span className="flex items-center gap-2"><span className="w-4 border-t-2 border-dashed border-brand-paper" />Lợi nhuận ròng</span>
                  <span className="hidden sm:inline ml-auto">Rê chuột lên biểu đồ để xem từng ngày</span>
                </div>
              </>
            ) : (
              <div className="h-[240px] rounded-[18px] border border-dashed border-white/15 flex flex-col items-center justify-center text-center px-6">
                <span className="material-symbols-outlined text-[34px] text-brand-kraft">query_stats</span>
                <p className="mt-3 font-display text-[18px] font-bold">Chưa có đơn nào trong 14 ngày qua</p>
                <p className="mt-1 max-w-[380px] text-[14px] text-brand-paper/65">
                  {shops.length === 0
                    ? 'Kết nối gian hàng để doanh thu và lợi nhuận từng ngày hiện ở đây.'
                    : 'Nhập file đơn hàng xuất từ Seller Center ở trang Gian hàng, biểu đồ sẽ cập nhật ngay.'}
                </p>
                {shops.length === 0 && (
                  <button
                    type="button"
                    onClick={() => navigate('/stores')}
                    className="mt-4 h-10 px-5 rounded-full bg-brand-paper text-brand-ink text-[14px] font-semibold hover:bg-white cursor-pointer"
                  >
                    Kết nối gian hàng
                  </button>
                )}
              </div>
            )}
          </div>
        </motion.section>

        <div className="xl:col-span-4 grid grid-cols-1 gap-5 sm:grid-cols-3 xl:grid-cols-1">
          {kpis.map((kpi, index) => (
            <motion.div
              key={kpi.label}
              {...enter(0.12 + index * 0.05)}
              className="rounded-[22px] bg-white border border-brand-line p-5 flex flex-col justify-between gap-3 shadow-[0_16px_36px_-30px_rgba(20,20,20,0.4)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] text-brand-muted">{kpi.label}</p>
                  {loading ? (
                    <Skeleton className="mt-2 h-8 w-28" />
                  ) : (
                    <p title={kpi.full || undefined} className={`mt-1 font-display text-[28px] leading-none font-bold tracking-[-0.03em] tabular-nums ${kpi.negative ? 'text-brand-accent' : 'text-brand-ink'}`}>
                      {kpi.value}
                    </p>
                  )}
                </div>
                {kpi.spark.length > 1 && hasSales && <Sparkline data={kpi.spark} width={92} height={36} color={kpi.color} ariaLabel={`Xu hướng ${kpi.label.toLowerCase()}`} />}
              </div>
              {kpi.link ? (
                <button type="button" onClick={() => kpi.link && navigate(kpi.link.path)} className="self-start inline-flex items-center gap-1 text-[13px] font-semibold text-brand-accent hover:text-brand-accent-hover cursor-pointer">
                  {kpi.link.label}
                  <span className="material-symbols-outlined text-[17px]">arrow_forward</span>
                </button>
              ) : (
                !loading && <Trend value={kpi.trend} />
              )}
            </motion.div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-7"
          title="Việc nên làm hôm nay"
          description={
            openReminders.length > 0
              ? `${openReminders.length} việc, xếp theo số tiền đang mất mỗi tuần`
              : 'Radar canh quảng cáo, tồn kho, giá, khuyến mãi, nội dung và kết nối gian hàng'
          }
          action={
            <Button variant="ghost" size="sm" onClick={() => navigate('/ai-tasks')}>
              Xem tất cả
            </Button>
          }
        >
          {!signalsLoaded ? (
            <div className="flex flex-col gap-3">
              {[0, 1, 2].map((key) => (
                <Skeleton key={key} className="h-[72px] w-full rounded-[16px]" />
              ))}
            </div>
          ) : openReminders.length === 0 ? (
            <div className="flex items-center gap-4 rounded-[18px] bg-success-container/60 px-4 py-5">
              <span className="w-11 h-11 shrink-0 rounded-full bg-success text-white flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]">done_all</span>
              </span>
              <div>
                <p className="text-[15px] font-semibold text-brand-ink">{shops.length === 0 ? 'Chưa có gì để theo dõi' : 'Mọi thứ đang ổn'}</p>
                <p className="text-[13px] text-brand-muted">
                  {shops.length === 0
                    ? 'Kết nối gian hàng để Trợ lý AI bắt đầu canh tồn kho, quảng cáo và nội dung.'
                    : 'Chưa thấy quảng cáo lỗ, hàng sắp hết, SKU bán dưới hoà vốn hay kết nối lỗi.'}
                </p>
              </div>
            </div>
          ) : (
            <ReminderList reminders={openReminders} limit={5} dismissingId={dismissingId} openingId={openingId} onAction={act} onDismiss={dismiss} onSnooze={snooze} />
          )}
        </SectionCard>

        <SectionCard
          className="xl:col-span-5"
          title="Gian hàng"
          description={shops.length > 0 ? `${shops.length} gian hàng đã kết nối` : 'Kết nối để gom đơn và tồn kho về một nơi'}
          action={
            <Button variant="ghost" size="sm" onClick={() => navigate('/stores')}>
              Quản lý
            </Button>
          }
        >
          {!signalsLoaded ? (
            <div className="flex flex-col gap-3">
              {[0, 1, 2].map((key) => (
                <Skeleton key={key} className="h-14 w-full rounded-[14px]" />
              ))}
            </div>
          ) : shops.length === 0 ? (
            <div className="grid grid-cols-3 gap-2.5">
              {(Object.keys(CHANNELS) as ChannelKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => navigate('/stores')}
                  className="flex flex-col items-center gap-2 rounded-[16px] border border-dashed border-brand-line px-2 py-4 text-[13px] font-medium text-brand-ink hover:border-brand-ink/40 hover:bg-brand-paper cursor-pointer transition-colors"
                >
                  <ChannelMark channel={key} />
                  {CHANNELS[key].label}
                </button>
              ))}
            </div>
          ) : (
            <ul className="flex flex-col gap-1 -mx-2">
              {shops.slice(0, 6).map((shop) => {
                const status = connectionMeta(shop.connectionStatus);
                const tone = CONNECTION_TONE_CLASSES[status.tone];
                return (
                  <li key={shop.id}>
                    <button
                      type="button"
                      onClick={() => navigate('/stores')}
                      className="w-full flex items-center gap-3 px-2 py-2.5 rounded-[14px] text-left hover:bg-brand-paper cursor-pointer"
                    >
                      <ChannelMark channel={shop.channel} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-[14px] font-semibold text-brand-ink">
                          <span className="truncate">{shop.shopName}</span>
                          <span className={`sm:hidden w-2 h-2 shrink-0 rounded-full ${tone.dot}`} aria-label={status.label} />
                        </span>
                        <span className="block truncate text-[12px] text-brand-muted">
                          {shop.productCount ?? 0} sản phẩm · {shop.lastSyncedAt ? `đồng bộ ${formatRelativeTime(shop.lastSyncedAt).toLowerCase()}` : 'chưa đồng bộ'}
                        </span>
                      </span>
                      <span className={`hidden sm:inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[12px] font-semibold ${tone.pill}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${tone.dot}`} />
                        {status.label}
                      </span>
                    </button>
                  </li>
                );
              })}
              {shops.length < 6 && (
                <li className="pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('/stores')}
                    className="w-full flex items-center gap-3 px-2 py-2.5 rounded-[14px] text-left text-[14px] font-medium text-brand-muted hover:text-brand-ink hover:bg-brand-paper cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-[11px] border border-dashed border-brand-line flex items-center justify-center">
                      <span className="material-symbols-outlined text-[20px]">add</span>
                    </span>
                    Kết nối thêm gian hàng
                  </button>
                </li>
              )}
            </ul>
          )}
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <SectionCard title="Sản phẩm theo kênh" description={productCount !== null ? `${formatCount(productCount)} sản phẩm trong kho chung` : undefined}>
          {channelMix.total === 0 ? (
            <div className="flex items-center justify-between gap-4 rounded-[16px] bg-brand-paper px-4 py-4">
              <p className="text-[14px] text-brand-muted">Chưa có sản phẩm nào được đồng bộ từ các kênh.</p>
              <Button size="sm" variant="outline" onClick={() => navigate('/products')}>
                Mở kho
              </Button>
            </div>
          ) : (
            <div>
              <div className="flex h-3 rounded-full overflow-hidden bg-brand-sand" aria-hidden="true">
                {channelMix.rows.map((row) => (
                  <motion.span
                    key={row.meta.key}
                    initial={{ width: 0 }}
                    animate={{ width: `${(row.value / channelMix.total) * 100}%` }}
                    transition={{ duration: reduceMotion ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
                    style={{ backgroundColor: row.meta.color }}
                    className="h-full first:rounded-l-full last:rounded-r-full border-r-2 border-white last:border-r-0"
                  />
                ))}
              </div>
              <ul className="mt-4 grid gap-2">
                {channelMix.rows.map((row) => (
                  <li key={row.meta.key} className="flex items-center gap-3 text-[14px]">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: row.meta.color }} />
                    <span className="flex-1 text-brand-ink">{row.meta.label}</span>
                    <span className="tabular-nums font-semibold text-brand-ink">{formatCount(row.value)}</span>
                    <span className="w-12 text-right tabular-nums text-brand-muted">{Math.round((row.value / channelMix.total) * 100)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Lượt AI tháng này"
          description={subscription ? `Gói ${subscription.planName}${resetDate ? `, làm mới ngày ${resetDate}` : ''}` : undefined}
          action={
            <Button variant="ghost" size="sm" onClick={() => navigate('/settings/plans')}>
              Xem gói
            </Button>
          }
        >
          {!subscription ? (
            <Skeleton className="h-16 w-full rounded-[14px]" />
          ) : (
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-[34px] leading-none font-extrabold tracking-[-0.035em] tabular-nums text-brand-ink">{formatCount(Math.max(0, aiQuota - aiUsed))}</span>
                <span className="text-[14px] text-brand-muted">lượt còn lại trên {formatCount(aiQuota)}</span>
              </div>
              <div className="mt-4 h-2.5 rounded-full bg-brand-sand overflow-hidden" aria-hidden="true">
                <motion.div
                  className={`h-full rounded-full ${aiQuota > 0 && aiUsed / aiQuota >= 0.8 ? 'bg-brand-accent' : 'bg-brand-ink'}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${aiQuota > 0 ? Math.min(100, (aiUsed / aiQuota) * 100) : 0}%` }}
                  transition={{ duration: reduceMotion ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              <p className="mt-3 text-[13px] text-brand-muted">
                {aiQuota > 0 && aiUsed / aiQuota >= 0.8
                  ? 'Sắp dùng hết lượt. Nâng gói để không bị ngắt giữa chừng khi viết nội dung.'
                  : `Đã dùng ${formatCount(aiUsed)} lượt để viết mô tả, kiểm tra nội dung và gợi ý giá.`}
              </p>
            </div>
          )}
        </SectionCard>
      </div>
    </PageContainer>
  );
};
