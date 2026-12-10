import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { reportApi, type DailyBreakdownDto, type OrderHeaderDto, type ReportAnomalyDto } from '../api/reportApi';
import type { AiReportInputs, AiReportMetric } from '../api/aiApi';
import { useWorkspaceSignals } from '../contexts/WorkspaceSignalsContext';
import { useAiAssistant, useAiPageContext } from '../contexts/AiAssistantContext';
import { useReportBreakdown } from '../hooks/useReportBreakdown';
import { Button, EmptyState, PageContainer, PageHeader, SectionCard, Skeleton } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { RevenueChart, type RevenueChartMarker } from '../components/overview/RevenueChart';
import { ReportBreakdown } from '../components/report/ReportBreakdown';
import { ChannelMark } from '../components/shared/ChannelMark';
import { formatCount, formatRelativeTime, formatVnd, formatVndCompact, percentChange } from '../utils/format';

type Range = 7 | 14 | 30;

const ORDER_STATUS: Record<string, { label: string; className: string }> = {
  pending: { label: 'Chờ xác nhận', className: 'bg-warning-container text-warning' },
  packing: { label: 'Đang đóng gói', className: 'bg-brand-sand text-brand-ink' },
  shipping: { label: 'Đang giao', className: 'bg-[#E8EFFD] text-[#1D4ED8]' },
  completed: { label: 'Hoàn tất', className: 'bg-success-container text-success' },
  cancelled: { label: 'Đã hủy', className: 'bg-error-container text-on-error-container' },
};

const METRIC_QUESTION: Record<AiReportMetric, string> = {
  gmv: 'Vì sao doanh thu kỳ này thay đổi so với kỳ trước?',
  orders: 'Vì sao số đơn kỳ này thay đổi so với kỳ trước?',
  aov: 'Vì sao giá trị đơn trung bình thay đổi?',
  day: 'Vì sao ngày này khác thường và tôi nên kiểm tra gì?',
};

function sumProfit(rows: DailyBreakdownDto[]): number {
  return rows.reduce((sum, row) => sum + row.netProfit, 0);
}

function shortDate(iso: string): string {
  const [, month, day] = iso.split('-');
  return `${Number(day)}/${Number(month)}`;
}

function anomalyText(anomaly: ReportAnomalyDto): string {
  const what = anomaly.metric === 'gmv' ? 'doanh thu' : 'số đơn';
  const value = anomaly.metric === 'gmv' ? formatVnd(anomaly.value) : `${formatCount(anomaly.value)} đơn`;
  const baseline = anomaly.metric === 'gmv' ? formatVnd(anomaly.baseline) : `${formatCount(anomaly.baseline)} đơn`;
  const deviation = Math.abs(anomaly.deviationPct).toLocaleString('vi-VN', { maximumFractionDigits: 0 });
  return `Ngày ${shortDate(anomaly.date)} ${what} ${value}, ${anomaly.direction === 'drop' ? 'thấp' : 'cao'} hơn ${deviation}% so với mức thường ngày ${baseline}`;
}

const Delta: React.FC<{ value: number | null }> = ({ value }) => {
  if (value === null) return <span className="block text-[12px] text-brand-muted">Chưa có kỳ trước để so</span>;
  const rounded = Math.round(value);
  const tone = rounded > 0 ? 'text-success' : rounded < 0 ? 'text-brand-accent' : 'text-brand-muted';
  return (
    <span className={`flex flex-wrap items-center gap-x-1 text-[12px] font-semibold ${tone}`}>
      <span className="material-symbols-outlined text-[16px]">{rounded > 0 ? 'trending_up' : rounded < 0 ? 'trending_down' : 'trending_flat'}</span>
      {rounded > 0 ? '+' : ''}
      {rounded}%<span className="font-normal text-brand-muted">so với kỳ trước</span>
    </span>
  );
};

export const ReportScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace } = useAuth();
  const { toast } = useToast();
  const { shops } = useWorkspaceSignals();
  const assistant = useAiAssistant();
  const [range, setRange] = useState<Range>(14);
  const [shopId, setShopId] = useState<string | null>(null);
  const [legacy, setLegacy] = useState<DailyBreakdownDto[]>([]);
  const [orders, setOrders] = useState<OrderHeaderDto[]>([]);
  const [orderPage, setOrderPage] = useState(0);
  const [orderTotalPages, setOrderTotalPages] = useState(0);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const { report, loading: loadingChart, error: reportError, reload } = useReportBreakdown(range, shopId);
  const activeShopId = shopId && shops.some((shop) => shop.id === shopId) ? shopId : null;

  useEffect(() => {
    if (!workspace) return;
    reportApi
      .getDailyBreakdown(workspace.id, range * 2)
      .then((res) => setLegacy(res.data.data ?? []))
      .catch(() => setLegacy([]));
  }, [workspace, range]);

  const loadOrders = useCallback(
    async (page: number) => {
      if (!workspace) return;
      const res = await reportApi.getOrders(workspace.id, page, 20);
      const data = res.data.data;
      setOrders((current) => (page === 0 ? data.content ?? [] : [...current, ...(data.content ?? [])]));
      setOrderPage(page);
      setOrderTotalPages(data.totalPages ?? 0);
    },
    [workspace],
  );

  useEffect(() => {
    setLoadingOrders(true);
    loadOrders(0)
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, [loadOrders]);

  const reportInputs = useMemo<AiReportInputs>(() => ({ days: range }), [range]);
  useAiPageContext({ screen: 'report', label: `Báo cáo ${range} ngày`, template: 'report_explain', shopId: activeShopId ?? undefined, reportInputs });

  const explain = (metric: AiReportMetric, date?: string) => {
    assistant.openAssistant(false);
    void assistant.ask(METRIC_QUESTION[metric], 'report_explain', { reportInputs: { days: range, metric, date } });
  };

  const profitByDate = useMemo(() => new Map(legacy.map((row) => [row.date, row.netProfit])), [legacy]);
  const chartData = useMemo<DailyBreakdownDto[]>(
    () => (report?.daily ?? []).filter((point) => point.current).map((point) => ({ date: point.date, gmv: point.gmv, orders: point.orders, netProfit: profitByDate.get(point.date) ?? 0 })),
    [report, profitByDate],
  );
  const markers = useMemo<RevenueChartMarker[]>(
    () => (report?.anomalies ?? []).map((anomaly) => ({ date: anomaly.date, tone: anomaly.direction, label: anomalyText(anomaly) })),
    [report],
  );
  const showProfit = activeShopId === null;
  const legacyCurrent = legacy.slice(-range);
  const legacyPrevious = legacy.length >= range * 2 ? legacy.slice(-range * 2, -range) : [];
  const now = report?.current;
  const before = report?.previous;
  const hasPrevious = Boolean(before && before.orders > 0);
  const shopById = useMemo(() => new Map(shops.map((shop) => [shop.id, shop])), [shops]);
  const profitNow = sumProfit(legacyCurrent);

  const kpis: Array<{ label: string; value: string; full: string; delta: number | null; metric: AiReportMetric | null; note?: string; negative?: boolean }> = [
    { label: 'Doanh thu', value: now ? formatVndCompact(now.gmv) : '—', full: now ? formatVnd(now.gmv) : '', delta: now && before && hasPrevious ? percentChange(now.gmv, before.gmv) : null, metric: 'gmv' },
    showProfit
      ? { label: 'Lợi nhuận ròng', value: formatVndCompact(profitNow), full: formatVnd(profitNow), delta: legacyPrevious.length === range && sumProfit(legacyPrevious) !== 0 ? percentChange(profitNow, sumProfit(legacyPrevious)) : null, metric: null, negative: profitNow < 0 }
      : { label: 'Lợi nhuận ròng', value: '—', full: '', delta: null, metric: null, note: 'Chưa tách lãi theo gian hàng' },
    { label: 'Đơn hàng', value: now ? formatCount(now.orders) : '—', full: now && now.cancelledOrders > 0 ? `${formatCount(now.cancelledOrders)} đơn huỷ không tính` : '', delta: now && before && hasPrevious ? percentChange(now.orders, before.orders) : null, metric: 'orders' },
    { label: 'Giá trị đơn trung bình', value: now && now.orders > 0 ? formatVndCompact(now.aov) : '—', full: now && now.orders > 0 ? formatVnd(now.aov) : '', delta: now && before && hasPrevious && now.orders > 0 ? percentChange(now.aov, before.aov) : null, metric: 'aov' },
  ];

  const exportCsv = () => {
    const header = 'Ngày,Doanh thu,Đơn hàng,Đơn huỷ';
    const lines = (report?.daily ?? []).filter((row) => row.current).map((row) => `${row.date},${row.gmv},${row.orders},${row.cancelledOrders}`);
    const blob = new Blob([`\uFEFF${[header, ...lines].join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bao-cao-${range}-ngay.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const hasSales = Boolean(now && now.orders > 0);

  return (
    <PageContainer>
      <PageHeader
        title="Báo cáo"
        description="Doanh thu, đơn hàng và giá trị đơn của mọi kênh, so với kỳ trước và tách ra vì đâu tăng hay giảm."
        actions={
          <>
            <label className="sr-only" htmlFor="report-shop">Gian hàng</label>
            <select
              id="report-shop"
              value={activeShopId ?? ''}
              onChange={(event) => setShopId(event.target.value || null)}
              className="h-10 max-w-[220px] rounded-full border border-brand-line bg-white pl-4 pr-9 text-[13px] font-semibold text-brand-ink cursor-pointer"
            >
              <option value="">Tất cả gian hàng</option>
              {shops.map((shop) => (
                <option key={shop.id} value={shop.id}>{shop.shopName}</option>
              ))}
            </select>
            <div role="radiogroup" aria-label="Khoảng thời gian" className="flex h-10 p-1 rounded-full bg-white border border-brand-line">
              {([7, 14, 30] as Range[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={range === value}
                  onClick={() => setRange(value)}
                  className={`px-3.5 rounded-full text-[13px] font-semibold cursor-pointer transition-colors ${range === value ? 'bg-brand-ink text-brand-paper' : 'text-brand-ink hover:bg-brand-paper'}`}
                >
                  {value} ngày
                </button>
              ))}
            </div>
            <Button variant="outline" onClick={exportCsv} disabled={!report} leftIcon={<span className="material-symbols-outlined text-[19px]">download</span>}>
              Tải CSV
            </Button>
          </>
        }
      />

      {reportError && (
        <div className="rounded-[18px] border border-error/20 bg-error-container/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[14px] text-on-error-container">{reportError}</p>
          <Button size="sm" variant="outline" onClick={reload}>Tải lại</Button>
        </div>
      )}

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="min-w-0 rounded-[20px] bg-white border border-brand-line p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[13px] text-brand-muted">{kpi.label}</p>
              {kpi.metric && hasSales && (
                <button
                  type="button"
                  onClick={() => kpi.metric && explain(kpi.metric)}
                  aria-label={`Giải thích ${kpi.label.toLowerCase()}`}
                  title="Giải thích bằng AI"
                  className="-mr-1 -mt-1 w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-brand-muted hover:bg-brand-paper hover:text-brand-ink cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                </button>
              )}
            </div>
            {loadingChart ? (
              <Skeleton className="mt-2 h-8 w-28" />
            ) : (
              <p title={kpi.full || undefined} className={`mt-1 font-display text-[24px] sm:text-[28px] leading-tight font-bold tracking-[-0.03em] tabular-nums ${kpi.negative ? 'text-brand-accent' : 'text-brand-ink'}`}>
                {kpi.value}
              </p>
            )}
            <div className="mt-2">{!loadingChart && (kpi.note ? <span className="block text-[12px] text-brand-muted">{kpi.note}</span> : <Delta value={kpi.delta} />)}</div>
          </div>
        ))}
      </div>

      <section aria-label="Biểu đồ doanh thu" className="relative overflow-hidden rounded-[26px] bg-brand-ink text-brand-paper p-5 sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(248,243,235,0.06)_1px,transparent_1px)] [background-size:22px_22px]" />
        <div className="relative flex items-center justify-between gap-4">
          <h2 className="text-[15px] font-semibold">{showProfit ? 'Doanh thu và lợi nhuận từng ngày' : 'Doanh thu từng ngày'}</h2>
          <div className="hidden sm:flex items-center gap-5 text-[12px] text-brand-paper/65">
            <span className="flex items-center gap-2"><span className="w-4 h-[3px] rounded-full bg-brand-kraft" />Doanh thu</span>
            {showProfit && <span className="flex items-center gap-2"><span className="w-4 border-t-2 border-dashed border-brand-paper" />Lợi nhuận ròng</span>}
            {markers.length > 0 && <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full border-2 border-[#FF8A80]" />Ngày bất thường</span>}
          </div>
        </div>
        <div className="relative mt-5">
          {loadingChart ? (
            <Skeleton tone="ink" className="h-[280px] w-full rounded-[16px]" />
          ) : hasSales && chartData.length > 1 ? (
            <RevenueChart data={chartData} height={280} showProfit={showProfit} markers={markers} onMarkerSelect={(date) => explain('day', date)} />
          ) : (
            <div className="h-[280px] rounded-[18px] border border-dashed border-white/15 flex flex-col items-center justify-center text-center px-6">
              <p className="font-display text-[18px] font-bold">Chưa có đơn trong {range} ngày qua</p>
              <p className="mt-1 max-w-[380px] text-[14px] text-brand-paper/65">Biểu đồ sẽ hiện khi gian hàng có đơn mới sau lần đồng bộ tới.</p>
            </div>
          )}
        </div>
        {!loadingChart && report && report.anomalies.length > 0 && (
          <ul className="relative mt-4 flex flex-col gap-2">
            {report.anomalies.map((anomaly) => (
              <li key={anomaly.date} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[14px] bg-white/[0.06] px-3.5 py-2.5">
                <span className="flex items-center gap-2.5 text-[13px] text-brand-paper/85">
                  <span className={`w-2.5 h-2.5 shrink-0 rounded-full border-2 ${anomaly.direction === 'drop' ? 'border-[#FF8A80]' : 'border-brand-paper'}`} aria-hidden="true" />
                  {anomalyText(anomaly)}
                </span>
                <button
                  type="button"
                  onClick={() => explain('day', anomaly.date)}
                  className="h-8 px-3 rounded-full bg-brand-paper text-brand-ink text-[12px] font-semibold cursor-pointer hover:bg-white"
                >
                  Giải thích ngày này
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {report && hasSales && (
        <SectionCard
          title="Doanh thu thay đổi vì đâu"
          description="Tách theo số đơn và giá trị đơn, theo kênh và theo SKU. Mỗi cột cộng lại đúng bằng doanh thu kỳ này."
        >
<ReportBreakdown report={report} />
        </SectionCard>
      )}

      <SectionCard
        title="Đơn hàng gần đây"
        description={orders.length > 0 ? 'Gom từ mọi gian hàng, mới nhất ở trên.' : undefined}
        bodyClassName="pb-2"
      >
        {loadingOrders ? (
          <div className="px-5 sm:px-6 pb-4 flex flex-col gap-3">
            {[0, 1, 2, 3].map((key) => (
              <Skeleton key={key} className="h-12 w-full rounded-[12px]" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon="receipt_long"
            title="Chưa có đơn hàng nào"
            description="Đơn từ Shopee, TikTok Shop và website sẽ về đây sau khi bạn kết nối gian hàng."
            action={<Button onClick={() => navigate('/stores')}>Kết nối gian hàng</Button>}
          />
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="h-11 text-[13px] text-brand-muted border-y border-brand-line bg-brand-paper/60">
                    <th scope="col" className="pl-6 pr-3 font-medium">Mã đơn</th>
                    <th scope="col" className="px-3 font-medium">Gian hàng</th>
                    <th scope="col" className="px-3 font-medium text-right">Số món</th>
                    <th scope="col" className="px-3 font-medium text-right">Giá trị</th>
                    <th scope="col" className="px-3 font-medium">Trạng thái</th>
                    <th scope="col" className="pl-3 pr-6 font-medium text-right">Đặt lúc</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-line">
                  {orders.map((order) => {
                    const shop = shopById.get(order.shopId);
                    const status = ORDER_STATUS[order.status] ?? { label: order.status, className: 'bg-brand-sand text-brand-ink' };
                    return (
                      <tr key={order.id} className="hover:bg-brand-paper/60">
                        <td className="pl-6 pr-3 py-3 text-[14px] font-semibold text-brand-ink tabular-nums">{order.externalOrderId}</td>
                        <td className="px-3 py-3">
                          <span className="flex items-center gap-2 text-[14px] text-brand-ink">
                            {shop && <ChannelMark channel={shop.channel} size="sm" />}
                            <span className="truncate max-w-[220px]">{shop?.shopName ?? 'Gian hàng đã ngắt'}</span>
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right text-[14px] tabular-nums">{order.itemCount}</td>
                        <td className="px-3 py-3 text-right text-[14px] font-semibold tabular-nums">{formatVnd(order.totalAmount)}</td>
                        <td className="px-3 py-3">
                          <span className={`inline-flex items-center h-6 px-2.5 rounded-full text-[12px] font-semibold ${status.className}`}>{status.label}</span>
                        </td>
                        <td className="pl-3 pr-6 py-3 text-right text-[13px] text-brand-muted" title={new Date(order.orderedAt).toLocaleString('vi-VN')}>
                          {formatRelativeTime(order.orderedAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <ul className="md:hidden flex flex-col divide-y divide-brand-line px-5">
              {orders.map((order) => {
                const shop = shopById.get(order.shopId);
                const status = ORDER_STATUS[order.status] ?? { label: order.status, className: 'bg-brand-sand text-brand-ink' };
                return (
                  <li key={order.id} className="py-3 flex items-center gap-3">
                    {shop && <ChannelMark channel={shop.channel} size="sm" />}
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold text-brand-ink tabular-nums">{order.externalOrderId}</p>
                      <p className="text-[12px] text-brand-muted">
                        {order.itemCount} món · {formatRelativeTime(order.orderedAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[14px] font-semibold tabular-nums">{formatVnd(order.totalAmount)}</p>
                      <span className={`inline-flex items-center h-5 px-2 rounded-full text-[11px] font-semibold ${status.className}`}>{status.label}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
            {orderPage + 1 < orderTotalPages && (
              <div className="flex justify-center py-4 border-t border-brand-line">
                <Button
                  variant="ghost"
                  isLoading={loadingMore}
                  onClick={async () => {
                    setLoadingMore(true);
                    try {
                      await loadOrders(orderPage + 1);
                    } catch {
                      toast('error', 'Chưa tải thêm được đơn. Thử lại sau.');
                    } finally {
                      setLoadingMore(false);
                    }
                  }}
                >
                  Xem thêm đơn
                </Button>
              </div>
            )}
          </>
        )}
      </SectionCard>
    </PageContainer>
  );
};
