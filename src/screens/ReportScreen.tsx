import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { reportApi, type DailyBreakdownDto, type OrderHeaderDto } from '../api/reportApi';
import { useWorkspaceSignals } from '../contexts/WorkspaceSignalsContext';
import { Button, EmptyState, PageContainer, PageHeader, SectionCard, Skeleton } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { RevenueChart } from '../components/overview/RevenueChart';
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

function totals(rows: DailyBreakdownDto[]) {
  return rows.reduce((acc, row) => ({ gmv: acc.gmv + row.gmv, orders: acc.orders + row.orders, profit: acc.profit + row.netProfit }), { gmv: 0, orders: 0, profit: 0 });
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
  const [range, setRange] = useState<Range>(14);
  const [daily, setDaily] = useState<DailyBreakdownDto[]>([]);
  const [orders, setOrders] = useState<OrderHeaderDto[]>([]);
  const [orderPage, setOrderPage] = useState(0);
  const [orderTotalPages, setOrderTotalPages] = useState(0);
  const [loadingChart, setLoadingChart] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (!workspace) return;
    setLoadingChart(true);
    reportApi
      .getDailyBreakdown(workspace.id, range * 2)
      .then((res) => setDaily(res.data.data ?? []))
      .catch(() => {
        setDaily([]);
        toast('error', 'Chưa tải được số liệu theo ngày. Thử tải lại trang.');
      })
      .finally(() => setLoadingChart(false));
  }, [workspace, range, toast]);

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

  const current = useMemo(() => daily.slice(-range), [daily, range]);
  const previous = useMemo(() => (daily.length >= range * 2 ? daily.slice(-range * 2, -range) : []), [daily, range]);
  const now = totals(current);
  const before = totals(previous);
  const hasPrevious = previous.length === range && before.orders > 0;
  const shopById = useMemo(() => new Map(shops.map((shop) => [shop.id, shop])), [shops]);

  const kpis = [
    { label: 'Doanh thu', value: formatVndCompact(now.gmv), full: formatVnd(now.gmv), delta: hasPrevious ? percentChange(now.gmv, before.gmv) : null },
    { label: 'Lợi nhuận ròng', value: formatVndCompact(now.profit), full: formatVnd(now.profit), delta: hasPrevious ? percentChange(now.profit, before.profit) : null },
    { label: 'Đơn hàng', value: formatCount(now.orders), full: '', delta: hasPrevious ? percentChange(now.orders, before.orders) : null },
    {
      label: 'Giá trị đơn trung bình',
      value: now.orders > 0 ? formatVndCompact(now.gmv / now.orders) : '—',
      full: now.orders > 0 ? formatVnd(Math.round(now.gmv / now.orders)) : '',
      delta: hasPrevious && before.orders > 0 && now.orders > 0 ? percentChange(now.gmv / now.orders, before.gmv / before.orders) : null,
    },
  ];

  const exportCsv = () => {
    const header = 'Ngày,Doanh thu,Đơn hàng,Lợi nhuận ròng';
    const lines = current.map((row) => `${row.date},${row.gmv},${row.orders},${row.netProfit}`);
    const blob = new Blob([`﻿${[header, ...lines].join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bao-cao-${range}-ngay.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const hasSales = now.orders > 0;

  return (
    <PageContainer>
      <PageHeader
        title="Báo cáo"
        description="Doanh thu, lợi nhuận và đơn hàng của mọi kênh, so với kỳ trước để thấy shop đang đi lên hay đi xuống."
        actions={
          <>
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
            <Button variant="outline" onClick={exportCsv} disabled={current.length === 0} leftIcon={<span className="material-symbols-outlined text-[19px]">download</span>}>
              Tải CSV
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="min-w-0 rounded-[20px] bg-white border border-brand-line p-4 sm:p-5">
            <p className="text-[13px] text-brand-muted">{kpi.label}</p>
            {loadingChart ? (
              <Skeleton className="mt-2 h-8 w-28" />
            ) : (
              <p title={kpi.full || undefined} className={`mt-1 font-display text-[24px] sm:text-[28px] leading-tight font-bold tracking-[-0.03em] tabular-nums ${kpi.label === 'Lợi nhuận ròng' && now.profit < 0 ? 'text-brand-accent' : 'text-brand-ink'}`}>
                {kpi.value}
              </p>
            )}
            <div className="mt-2">{!loadingChart && <Delta value={kpi.delta} />}</div>
          </div>
        ))}
      </div>

      <section aria-label="Biểu đồ doanh thu" className="relative overflow-hidden rounded-[26px] bg-brand-ink text-brand-paper p-5 sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(248,243,235,0.06)_1px,transparent_1px)] [background-size:22px_22px]" />
        <div className="relative flex items-center justify-between gap-4">
          <h2 className="text-[15px] font-semibold">Doanh thu và lợi nhuận từng ngày</h2>
          <div className="hidden sm:flex items-center gap-5 text-[12px] text-brand-paper/65">
            <span className="flex items-center gap-2"><span className="w-4 h-[3px] rounded-full bg-brand-kraft" />Doanh thu</span>
            <span className="flex items-center gap-2"><span className="w-4 border-t-2 border-dashed border-brand-paper" />Lợi nhuận ròng</span>
          </div>
        </div>
        <div className="relative mt-5">
          {loadingChart ? (
            <Skeleton tone="ink" className="h-[280px] w-full rounded-[16px]" />
          ) : hasSales && current.length > 1 ? (
            <RevenueChart data={current} height={280} />
          ) : (
            <div className="h-[280px] rounded-[18px] border border-dashed border-white/15 flex flex-col items-center justify-center text-center px-6">
              <p className="font-display text-[18px] font-bold">Chưa có đơn trong {range} ngày qua</p>
              <p className="mt-1 max-w-[380px] text-[14px] text-brand-paper/65">Biểu đồ sẽ hiện khi gian hàng có đơn mới sau lần đồng bộ tới.</p>
            </div>
          )}
        </div>
      </section>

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
