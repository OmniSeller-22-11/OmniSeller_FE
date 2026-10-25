import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import { aiApi, type AiReminderResponse } from '../api/aiApi';
import { reportApi, type ReportSummaryDto } from '../api/reportApi';
import { billingApi, type SubscriptionResponse } from '../api/billingApi';
import { productApi } from '../api/productApi';
import { shopApi, type ShopResponseDto } from '../api/shopApi';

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
    case 'syncing': return { label: 'Đang đồng bộ', color: 'text-[#5B3FD9]', dot: 'bg-[#5B3FD9]' };
    case 'expired': return { label: 'Hết hạn login', color: 'text-[#8A5A00]', dot: 'bg-amber-500' };
    case 'error': return { label: 'Lỗi kết nối', color: 'text-[#B42318]', dot: 'bg-red-500' };
    default: return { label: status, color: 'text-[#6B6785]', dot: 'bg-gray-400' };
  }
};

export const OverviewScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace, user } = useContext(AuthContext);
  const [reminders, setReminders] = useState<AiReminderResponse[]>([]);
  const [dismissingId, setDismissingId] = useState<string | null>(null);
  const [reportSummary, setReportSummary] = useState<ReportSummaryDto | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionResponse | null>(null);
  const [productCount, setProductCount] = useState<number | null>(null);
  const [shops, setShops] = useState<ShopResponseDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!workspace) return;
    setLoading(true);
    Promise.allSettled([
      aiApi.getReminders(workspace.id).then(res => setReminders(res.data.data)),
      reportApi.getReportSummary(workspace.id).then(res => setReportSummary(res.data.data)),
      billingApi.getSubscription(workspace.id).then(res => setSubscription(res.data.data)),
      productApi.getProducts(workspace.id, 0, 1).then(res => setProductCount(res.data.data.totalElements)),
      shopApi.getShops(workspace.id).then(res => setShops(res.data.data)),
    ]).finally(() => setLoading(false));
  }, [workspace]);

  const handleDismiss = async (id: string) => {
    setDismissingId(id);
    try {
      await aiApi.dismissReminder(id);
      setReminders(prev => prev.filter(r => r.id !== id));
    } catch { /* silent */ }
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

  return (
    <div className="w-full min-h-screen bg-[#fdf8ff] pb-16">
      <div className="px-6 py-6 flex flex-col gap-6 max-w-[1600px] w-full mx-auto">
        {/* Welcome Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-['Be_Vietnam_Pro'] text-[24px] font-bold text-[#1b1735]">
                Xin chào, {displayName} 👋
              </span>
              {planName && (
                <span className="px-2 py-0.5 rounded-full bg-[#E7F7ED] text-[#0E7A3D] text-[11px] font-semibold border border-[#0E7A3D]/20">
                  Gói {planName}
                </span>
              )}
            </div>
            <p className="font-['Inter'] text-[14px] text-[#484555]">
              Tổng quan kinh doanh đa kênh của workspace {workspace?.name || ''}.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/stores')}
              className="h-10 px-4 rounded-lg bg-white border border-[#E4E1F0] text-[#1b1735] font-['Inter'] text-[13px] font-medium hover:bg-[#ebe5ff] transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">storefront</span>
              <span>Quản lý {shops.length} gian hàng</span>
            </button>
            <button
              onClick={() => navigate('/ai-tasks')}
              className="h-10 px-4 rounded-lg bg-[#5B3FD9] text-white font-['Inter'] text-[13px] font-semibold hover:bg-[#431dc1] transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">smart_toy</span>
              <span>Tác vụ AI</span>
            </button>
          </div>
        </div>

        {/* AI Reminders Section */}
        <div className="bg-white rounded-xl border border-[#E4E1F0] p-6 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-[#E4E1F0]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#5B3FD9] text-white flex items-center justify-center">
                <span className="material-symbols-outlined text-[17px]">notifications_active</span>
              </div>
              <h3 className="font-['Be_Vietnam_Pro'] text-[16px] font-semibold text-[#1b1735]">
                AI nhắc việc
              </h3>
              {reminders.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#5B3FD9] text-white text-[11px] font-bold min-w-[20px] text-center">
                  {reminders.length}
                </span>
              )}
            </div>
          </div>

          {reminders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <span className="material-symbols-outlined text-[40px] text-[#E4E1F0] mb-2">task_alt</span>
              <p className="font-['Inter'] text-[14px] text-[#6B6785]">
                Không có việc nào cần chú ý
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E4E1F0]/60">
              {reminders.map(reminder => {
                const cfg = severityConfig[reminder.severity] ?? severityConfig.info;
                return (
                  <div key={reminder.id} className="py-3 flex items-start gap-3 first:pt-4">
                    <div className={`w-8 h-8 rounded-lg ${cfg.bg} ${cfg.border} border flex items-center justify-center shrink-0 mt-0.5`}>
                      <span className={`material-symbols-outlined text-[18px] ${cfg.color}`}>{cfg.icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-['Inter'] text-[13px] font-semibold text-[#1b1735]">{reminder.title}</p>
                      {reminder.subtitle && (
                        <p className="font-['Inter'] text-[12px] text-[#6B6785] mt-0.5">{reminder.subtitle}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {reminder.actionLabel && (
                        <button
                          onClick={() => handleReminderAction(reminder)}
                          className="h-8 px-3 rounded-lg bg-[#f1ebff] text-[#431dc1] font-['Inter'] text-[12px] font-semibold hover:bg-[#ebe5ff] transition-colors"
                        >
                          {reminder.actionLabel}
                        </button>
                      )}
                      <button
                        onClick={() => handleDismiss(reminder.id)}
                        disabled={dismissingId === reminder.id}
                        className="w-8 h-8 rounded-lg text-[#6B6785] hover:text-[#1b1735] hover:bg-[#f1ebff] flex items-center justify-center transition-colors disabled:opacity-50"
                        title="Bỏ qua"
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

        {/* 4 KPI Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-[#E4E1F0] shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#6B6785]">
              <span className="font-['Inter'] text-[13px] font-medium">Tổng doanh thu (GMV)</span>
              <span className="material-symbols-outlined text-[20px] text-[#431dc1]">payments</span>
            </div>
            <div className="mt-3">
              <span className="font-['Be_Vietnam_Pro'] text-[26px] font-bold text-[#1b1735] tabular-nums">
                {loading ? '—' : formatVnd(reportSummary?.totalGmv ?? 0)}
              </span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#E4E1F0] shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#6B6785]">
              <span className="font-['Inter'] text-[13px] font-medium">Tổng đơn hàng</span>
              <span className="material-symbols-outlined text-[20px] text-[#EE4D2D]">shopping_cart</span>
            </div>
            <div className="mt-3">
              <span className="font-['Be_Vietnam_Pro'] text-[26px] font-bold text-[#1b1735] tabular-nums">
                {loading ? '—' : `${(reportSummary?.totalOrders ?? 0).toLocaleString('vi-VN')} đơn`}
              </span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#E4E1F0] shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#6B6785]">
              <span className="font-['Inter'] text-[13px] font-medium">Sản phẩm</span>
              <span className="material-symbols-outlined text-[20px] text-[#12A150]">inventory</span>
            </div>
            <div className="mt-3">
              <span className="font-['Be_Vietnam_Pro'] text-[26px] font-bold text-[#1b1735] tabular-nums">
                {loading ? '—' : `${productCount ?? 0} sản phẩm`}
              </span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#E4E1F0] shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#6B6785]">
              <span className="font-['Inter'] text-[13px] font-medium">Lượt hỏi AI đã dùng</span>
              <span className="material-symbols-outlined text-[20px] text-[#5B3FD9]">psychology</span>
            </div>
            <div className="mt-3">
              <span className="font-['Be_Vietnam_Pro'] text-[26px] font-bold text-[#5B3FD9] tabular-nums">
                {loading ? '—' : `${aiUsed} / ${aiQuota}`}
              </span>
              {!loading && aiQuota > 0 && (
                <div className="flex items-center gap-1.5 mt-1 text-[12px] font-['Inter']">
                  <span className="text-[#5B3FD9] font-medium">Còn {aiRemaining} lượt</span>
                  {resetDate && <span className="text-[#6B6785]">· Reset ngày {resetDate}</span>}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2-Column Split: Profit Summary & Store Status */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profit Summary */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-[#E4E1F0] p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E4E1F0]">
                <div>
                  <h3 className="font-['Be_Vietnam_Pro'] text-[16px] font-semibold text-[#1b1735]">
                    Tổng hợp lợi nhuận
                  </h3>
                  <p className="font-['Inter'] text-[12px] text-[#6B6785] mt-0.5">
                    Dữ liệu tổng hợp từ các kênh bán hàng
                  </p>
                </div>
                <button
                  onClick={() => navigate('/pricing')}
                  className="font-['Inter'] text-[12px] text-[#431dc1] font-semibold hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <span>Xem chi tiết</span>
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </button>
              </div>

              <div className="py-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#F6F4FF] border border-[#e5deff]">
                    <p className="font-['Inter'] text-[12px] text-[#6B6785] mb-1">Tổng doanh thu (GMV)</p>
                    <p className="font-['Be_Vietnam_Pro'] text-[20px] font-bold text-[#1b1735]">
                      {loading ? '—' : formatVnd(reportSummary?.totalGmv ?? 0)}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-[#E7F7ED] border border-[#0E7A3D]/20">
                    <p className="font-['Inter'] text-[12px] text-[#6B6785] mb-1">Lợi nhuận ròng</p>
                    <p className="font-['Be_Vietnam_Pro'] text-[20px] font-bold text-[#0E7A3D]">
                      {loading ? '—' : formatVnd(reportSummary?.totalNetProfit ?? 0)}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-white border border-[#E4E1F0]">
                    <p className="font-['Inter'] text-[12px] text-[#6B6785] mb-1">Tổng đơn hàng</p>
                    <p className="font-['Be_Vietnam_Pro'] text-[20px] font-bold text-[#1b1735]">
                      {loading ? '—' : (reportSummary?.totalOrders ?? 0).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-white border border-[#E4E1F0]">
                    <p className="font-['Inter'] text-[12px] text-[#6B6785] mb-1">ROAS trung bình</p>
                    <p className="font-['Be_Vietnam_Pro'] text-[20px] font-bold text-[#1b1735]">
                      {loading ? '—' : `${(reportSummary?.avgRoas ?? 0).toFixed(1)}x`}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F6F4FF] border border-[#e5deff] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#5B3FD9] text-white flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                </div>
                <div>
                  <p className="font-['Inter'] text-[13px] font-semibold text-[#1b1735]">
                    Trợ lý AI bôi đen để hỏi
                  </p>
                  <p className="font-['Inter'] text-[11px] text-[#6B6785]">
                    Bôi đen bất kỳ con số hoặc sản phẩm nào để AI giải thích biến động và đề xuất giá
                  </p>
                </div>
              </div>
              <button
                onClick={() => navigate('/products')}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#E4E1F0] text-[#431dc1] font-['Inter'] text-[12px] font-semibold hover:bg-white/80 transition-colors cursor-pointer"
              >
                Dùng thử
              </button>
            </div>
          </div>

          {/* Store Status Card - from real API */}
          <div className="bg-white rounded-xl border border-[#E4E1F0] p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[#E4E1F0]">
                <h3 className="font-['Be_Vietnam_Pro'] text-[16px] font-semibold text-[#1b1735]">
                  Trạng thái {shops.length} gian hàng
                </h3>
                <button
                  onClick={() => navigate('/stores')}
                  className="font-['Inter'] text-[12px] text-[#431dc1] font-medium hover:underline cursor-pointer"
                >
                  Chi tiết
                </button>
              </div>

              {loading ? (
                <div className="py-6 flex justify-center">
                  <div className="w-6 h-6 border-2 border-[#5B3FD9] border-t-transparent rounded-full animate-spin" />
                </div>
              ) : shops.length === 0 ? (
                <div className="py-6 text-center">
                  <p className="font-['Inter'] text-[13px] text-[#6B6785]">Chưa kết nối gian hàng nào</p>
                </div>
              ) : (
                <div className="py-3 divide-y divide-[#E4E1F0]/60 space-y-3 font-['Inter'] text-[13px]">
                  {shops.map(shop => {
                    const st = connectionStatusLabel(shop.connectionStatus);
                    return (
                      <div key={shop.id} className="pt-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${st.dot}`}></span>
                          <span className="font-medium text-[#1b1735]">{shop.shopName}</span>
                        </div>
                        <span className={`${st.color} font-semibold text-[12px]`}>{st.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-[#E4E1F0]">
              <button
                onClick={() => navigate('/stores')}
                className="w-full py-2 rounded-lg bg-[#5B3FD9] text-white font-['Inter'] text-[13px] font-semibold hover:bg-[#431dc1] transition-colors flex items-center justify-center gap-1 cursor-pointer"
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
