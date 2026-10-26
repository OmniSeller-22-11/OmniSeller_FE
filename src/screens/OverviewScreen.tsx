import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import { aiApi, type AiReminderResponse } from '../api/aiApi';
import { reportApi, type ReportSummaryDto, type DailyBreakdownDto } from '../api/reportApi';
import { billingApi, type SubscriptionResponse } from '../api/billingApi';
import { productApi } from '../api/productApi';
import { shopApi, type ShopResponseDto } from '../api/shopApi';
import { Chart, type ChartDataItem, Sparkline } from '../components/ui';
import { useToast } from '../components/ui/Toast';

const severityConfig: Record<string, { icon: string; color: string; bg: string; border: string }> = {
  critical: { icon: 'error', color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200' },
  warning: { icon: 'warning', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' },
  info: { icon: 'info', color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200' },
};

const formatVnd = (amount: number): string => {
  if (amount >= 1_000_000_000) return (amount / 1_000_000_000).toFixed(1).replace('.', ',') + 'B₫';
  if (amount >= 1_000_000) return (amount / 1_000_000).toFixed(1).replace('.', ',') + 'M₫';
  return amount.toLocaleString('vi-VN') + '₫';
};

const connectionStatusLabel = (status: string): { label: string; color: string; dot: string } => {
  switch (status) {
    case 'connected': return { label: 'Đồng bộ OK', color: 'text-emerald-700', dot: 'bg-emerald-500' };
    case 'syncing': return { label: 'Đang đồng bộ', color: 'text-primary-container', dot: 'bg-primary-container' };
    case 'expired': return { label: 'Hết hạn login', color: 'text-warning', dot: 'bg-amber-500' };
    case 'error': return { label: 'Lỗi kết nối', color: 'text-error', dot: 'bg-red-500' };
    default: return { label: status, color: 'text-on-surface-muted', dot: 'bg-gray-400' };
  }
};

export const OverviewScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace, user } = useContext(AuthContext);
  const { toast } = useToast();
  const [reminders, setReminders] = useState<AiReminderResponse[]>([]);
  const [dismissingId, setDismissingId] = useState<string | null>(null);
  const [reportSummary, setReportSummary] = useState<ReportSummaryDto | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionResponse | null>(null);
  const [productCount, setProductCount] = useState<number | null>(null);
  const [shops, setShops] = useState<ShopResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [dailyBreakdown, setDailyBreakdown] = useState<DailyBreakdownDto[]>([]);

  useEffect(() => {
    if (!workspace) return;
    setLoading(true);
    Promise.allSettled([
      aiApi.getReminders(workspace.id).then(res => setReminders(res.data.data)),
      reportApi.getReportSummary(workspace.id).then(res => setReportSummary(res.data.data)),
      billingApi.getSubscription(workspace.id).then(res => setSubscription(res.data.data)),
      productApi.getProducts(workspace.id, 0, 1).then(res => setProductCount(res.data.data.totalElements)),
      shopApi.getShops(workspace.id).then(res => setShops(res.data.data)),
      reportApi.getDailyBreakdown(workspace.id, 14).then(res => setDailyBreakdown(res.data.data)),
    ]).finally(() => setLoading(false));
  }, [workspace]);

  const handleDismiss = async (id: string) => {
    setDismissingId(id);
    try {
      await aiApi.dismissReminder(id);
      setReminders(prev => prev.filter(r => r.id !== id));
    } catch { toast('error', 'Không thể bỏ qua nhắc việc'); }
    setDismissingId(null);
  };

  const handleReminderAction = (reminder: AiReminderResponse) => {
    if (reminder.reminderType === 'stock_low' && reminder.targetProductId) {
      navigate(`/products/${reminder.targetProductId}/edit`);
    } else if (reminder.reminderType === 'ads_below_breakeven') {
      navigate('/pricing');
    } else if (reminder.reminderType === 'missing_keywords') {
      navigate('/products');
    }
  };

  const displayName = user?.name || 'bạn';
  const planName = subscription?.planName || '';
  const aiUsed = subscription?.aiUsedCount ?? 0;
  const aiQuota = subscription?.aiQuotaMonthly ?? 0;
  const aiRemaining = Math.max(0, aiQuota - aiUsed);
  const resetDate = subscription?.aiQuotaResetDate
    ? new Date(subscription.aiQuotaResetDate).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
    : '';


  const channelColorMap: Record<string, string> = {
    shopee: 'var(--color-channel-shopee)',
    tiktok_shop: 'var(--color-channel-tiktok)',
    website: 'var(--color-channel-web)',
  };

  const channelLabelMap: Record<string, string> = {
    shopee: 'Shopee',
    tiktok_shop: 'TikTok Shop',
    website: 'Website',
  };

  const channelDonutData: ChartDataItem[] = React.useMemo(() => {
    if (shops.length === 0) return [];
    const grouped = new Map<string, number>();
    shops.forEach(s => {
      const prev = grouped.get(s.channel) ?? 0;
      grouped.set(s.channel, prev + (s.productCount ?? 0));
    });
    return Array.from(grouped.entries())
      .filter(([, v]) => v > 0)
      .map(([ch, count]) => ({
        label: channelLabelMap[ch] ?? ch,
        value: count,
        color: channelColorMap[ch] ?? 'var(--color-outline)',
      }));
  }, [shops]);

  return (
    <div className="w-full min-h-screen bg-surface pb-16">
      <div className="px-6 py-6 flex flex-col gap-6 max-w-[1600px] w-full mx-auto">
        {/* Welcome Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-heading text-[24px] font-bold text-on-surface">
                Xin chào, {displayName} 👋
              </span>
              {planName && (
                <span className="px-2 py-0.5 rounded-full bg-success-container text-success text-[11px] font-semibold border border-success/20">
                  Gói {planName}
                </span>
              )}
            </div>
            <p className=" text-[14px] text-on-surface-variant">
              Tổng quan kinh doanh đa kênh của workspace {workspace?.name || ''}.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/stores')}
              className="h-10 px-4 rounded-lg bg-white border border-outline-border text-on-surface  text-[13px] font-medium hover:bg-surface-container-high transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">storefront</span>
              <span>Quản lý {shops.length} gian hàng</span>
            </button>
            <button
              onClick={() => navigate('/ai-tasks')}
              className="h-10 px-4 rounded-lg bg-primary-container text-white  text-[13px] font-semibold hover:bg-primary transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">smart_toy</span>
              <span>Tác vụ AI</span>
            </button>
          </div>
        </div>

        {/* AI Reminders Section */}
        <div className="bg-white rounded-xl border border-outline-border p-6 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-outline-border">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary-container text-white flex items-center justify-center">
                <span className="material-symbols-outlined text-[17px]">notifications_active</span>
              </div>
              <h3 className="font-heading text-[16px] font-semibold text-on-surface">
                AI nhắc việc
              </h3>
              {reminders.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-primary-container text-white text-[11px] font-bold min-w-[20px] text-center">
                  {reminders.length}
                </span>
              )}
            </div>
          </div>

          {reminders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <span className="material-symbols-outlined text-[40px] text-outline-border mb-2">task_alt</span>
              <p className=" text-[14px] text-on-surface-muted">
                Không có việc nào cần chú ý
              </p>
            </div>
          ) : (
            <div className="divide-y divide-outline-border/60">
              {reminders.map(reminder => {
                const cfg = severityConfig[reminder.severity] ?? severityConfig.info;
                return (
                  <div key={reminder.id} className="py-3 flex items-start gap-3 first:pt-4">
                    <div className={`w-8 h-8 rounded-lg ${cfg.bg} ${cfg.border} border flex items-center justify-center shrink-0 mt-0.5`}>
                      <span className={`material-symbols-outlined text-[18px] ${cfg.color}`}>{cfg.icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className=" text-[13px] font-semibold text-on-surface">{reminder.title}</p>
                      {reminder.subtitle && (
                        <p className=" text-[12px] text-on-surface-muted mt-0.5">{reminder.subtitle}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {reminder.actionLabel && (
                        <button
                          onClick={() => handleReminderAction(reminder)}
                          className="h-8 px-3 rounded-lg bg-surface-container text-primary  text-[12px] font-semibold hover:bg-surface-container-high transition-colors"
                        >
                          {reminder.actionLabel}
                        </button>
                      )}
                      <button
                        onClick={() => handleDismiss(reminder.id)}
                        disabled={dismissingId === reminder.id}
                        className="w-8 h-8 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-container flex items-center justify-center transition-colors disabled:opacity-50"
                        title="Bỏ qua"
                        aria-label="Bỏ qua nhắc việc"
                      >
                        <span className="material-symbols-outlined text-[18px]">close</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Hero Metric + 3 Secondary */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Main GMV hero card */}
          <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-outline-border shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-muted">
              <span className="text-[13px] font-medium">Tổng doanh thu (GMV)</span>
              <span className="material-symbols-outlined text-[20px] text-primary">payments</span>
            </div>
            <div className="mt-2">
              <span className="font-heading text-[32px] font-bold text-on-surface tabular-nums">
                {loading ? '—' : formatVnd(reportSummary?.totalGmv ?? 0)}
              </span>
            </div>
            {!loading && dailyBreakdown.length >= 2 && (
              <div className="mt-3">
                <Sparkline
                  data={dailyBreakdown.map(d => d.gmv)}
                  width={280}
                  height={48}
                  color="var(--color-primary)"
                  ariaLabel="Xu hướng doanh thu 14 ngày"
                />
              </div>
            )}
          </div>

          {/* 3 Secondary cards */}
          <div className="bg-white p-5 rounded-xl border border-outline-border shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-muted">
              <span className="text-[13px] font-medium">Tổng đơn hàng</span>
              <span className="material-symbols-outlined text-[20px] text-channel-shopee">shopping_cart</span>
            </div>
            <div className="mt-2">
              <span className="font-heading text-[24px] font-bold text-on-surface tabular-nums">
                {loading ? '—' : (reportSummary?.totalOrders ?? 0).toLocaleString('vi-VN')}
              </span>
              <span className="text-[13px] text-on-surface-muted ml-1">đơn</span>
            </div>
            {!loading && dailyBreakdown.length >= 2 && (
              <Sparkline data={dailyBreakdown.map(d => d.orders)} width={120} height={28} color="var(--color-channel-shopee)" ariaLabel="Xu hướng đơn hàng" />
            )}
          </div>

          <div className="bg-white p-5 rounded-xl border border-outline-border shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-on-surface-muted">
              <span className="text-[13px] font-medium">Lợi nhuận ròng</span>
              <span className="material-symbols-outlined text-[20px] text-success">trending_up</span>
            </div>
            <div className="mt-2">
              <span className="font-heading text-[24px] font-bold text-success tabular-nums">
                {loading ? '—' : formatVnd(reportSummary?.totalNetProfit ?? 0)}
              </span>
            </div>
            {!loading && dailyBreakdown.length >= 2 && (
              <Sparkline data={dailyBreakdown.map(d => d.netProfit)} width={120} height={28} color="var(--color-success)" ariaLabel="Xu hướng lợi nhuận" />
            )}
          </div>
        </div>

        {/* Secondary info row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-outline-border shadow-xs">
            <p className="text-[12px] text-on-surface-muted">Sản phẩm</p>
            <p className="font-heading text-[20px] font-bold text-on-surface tabular-nums mt-1">
              {loading ? '—' : productCount ?? 0}
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-outline-border shadow-xs">
            <p className="text-[12px] text-on-surface-muted">ROAS trung bình</p>
            <p className="font-heading text-[20px] font-bold text-on-surface tabular-nums mt-1">
              {loading ? '—' : (reportSummary?.avgRoas ?? 0).toFixed(1) + 'x'}
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-outline-border shadow-xs">
            <p className="text-[12px] text-on-surface-muted">AI đã dùng</p>
            <p className="font-heading text-[20px] font-bold text-primary-container tabular-nums mt-1">
              {loading ? '—' : aiUsed + ' / ' + aiQuota}
            </p>
            {!loading && resetDate && (
              <p className="text-[11px] text-on-surface-muted mt-0.5">Reset ngày {resetDate}</p>
            )}
          </div>
        </div>

        {/* 2-Column Split: Profit Summary & Store Status */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profit Summary */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-outline-border p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-outline-border">
                <div>
                  <h3 className="font-heading text-[16px] font-semibold text-on-surface">
                    Tổng hợp lợi nhuận
                  </h3>
                  <p className=" text-[12px] text-on-surface-muted mt-0.5">
                    Dữ liệu tổng hợp từ các kênh bán hàng
                  </p>
                </div>
                <button
                  onClick={() => navigate('/pricing')}
                  className=" text-[12px] text-primary font-semibold hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <span>Xem chi tiết</span>
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </button>
              </div>

              <div className="py-5 space-y-4">
                <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1 grid grid-cols-2 gap-4 content-start">
                  <div className="p-4 rounded-xl bg-surface-container-low border border-surface-container-highest">
                    <p className=" text-[12px] text-on-surface-muted mb-1">Tổng doanh thu (GMV)</p>
                    <p className="font-heading text-[20px] font-bold text-on-surface">
                      {loading ? '—' : formatVnd(reportSummary?.totalGmv ?? 0)}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-success-container border border-success/20">
                    <p className=" text-[12px] text-on-surface-muted mb-1">Lợi nhuận ròng</p>
                    <p className="font-heading text-[20px] font-bold text-success">
                      {loading ? '—' : formatVnd(reportSummary?.totalNetProfit ?? 0)}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-white border border-outline-border">
                    <p className=" text-[12px] text-on-surface-muted mb-1">Tổng đơn hàng</p>
                    <p className="font-heading text-[20px] font-bold text-on-surface">
                      {loading ? '—' : (reportSummary?.totalOrders ?? 0).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-white border border-outline-border">
                    <p className=" text-[12px] text-on-surface-muted mb-1">ROAS trung bình</p>
                    <p className="font-heading text-[20px] font-bold text-on-surface">
                      {loading ? '—' : `${(reportSummary?.avgRoas ?? 0).toFixed(1)}x`}
                    </p>
                  </div>
                </div>

                {/* Channel distribution donut */}
                {!loading && channelDonutData.length > 0 && (
                  <div className="flex flex-col items-center justify-center lg:w-[200px] shrink-0">
                    <p className=" text-[12px] text-on-surface-muted mb-2">Sản phẩm theo kênh</p>
                    <Chart
                      type="donut"
                      data={channelDonutData}
                      width={160}
                      height={160}
                      innerRadiusFraction={0.58}
                      centerValue={String(channelDonutData.reduce((s, d) => s + d.value, 0))}
                      centerLabel="sản phẩm"
                      ariaLabel="Phân bổ sản phẩm theo kênh bán"
                    />
                  </div>
                )}
              </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container-low border border-surface-container-highest flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary-container text-white flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                </div>
                <div>
                  <p className=" text-[13px] font-semibold text-on-surface">
                    Trợ lý AI bôi đen để hỏi
                  </p>
                  <p className=" text-[11px] text-on-surface-muted">
                    Bôi đen bất kỳ con số hoặc sản phẩm nào để AI giải thích biến động và đề xuất giá
                  </p>
                </div>
              </div>
              <button
                onClick={() => navigate('/products')}
                className="px-3 py-1.5 rounded-lg bg-white border border-outline-border text-primary  text-[12px] font-semibold hover:bg-white/80 transition-colors cursor-pointer"
              >
                Dùng thử
              </button>
            </div>
          </div>

          {/* Store Status Card - from real API */}
          <div className="bg-white rounded-xl border border-outline-border p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-outline-border">
                <h3 className="font-heading text-[16px] font-semibold text-on-surface">
                  Trạng thái {shops.length} gian hàng
                </h3>
                <button
                  onClick={() => navigate('/stores')}
                  className=" text-[12px] text-primary font-medium hover:underline cursor-pointer"
                >
                  Chi tiết
                </button>
              </div>

              {loading ? (
                <div className="py-6 flex justify-center">
                  <div className="w-6 h-6 border-2 border-primary-container border-t-transparent rounded-full animate-spin" />
                </div>
              ) : shops.length === 0 ? (
                <div className="py-6 text-center">
                  <p className=" text-[13px] text-on-surface-muted">Chưa kết nối gian hàng nào</p>
                </div>
              ) : (
                <div className="py-3 divide-y divide-outline-border/60 space-y-3  text-[13px]">
                  {shops.map(shop => {
                    const st = connectionStatusLabel(shop.connectionStatus);
                    return (
                      <div key={shop.id} className="pt-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${st.dot}`}></span>
                          <span className="font-medium text-on-surface">{shop.shopName}</span>
                        </div>
                        <span className={`${st.color} font-semibold text-[12px]`}>{st.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-outline-border">
              <button
                onClick={() => navigate('/stores')}
                className="w-full py-2 rounded-lg bg-primary-container text-white  text-[13px] font-semibold hover:bg-primary transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">sync</span>
                <span>Quản lý gian hàng</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
