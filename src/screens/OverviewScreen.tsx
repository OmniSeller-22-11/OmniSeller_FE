import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import { aiApi, type AiReminderResponse } from '../api/aiApi';

const severityConfig: Record<string, { icon: string; color: string; bg: string; border: string }> = {
  critical: { icon: 'error', color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200' },
  warning: { icon: 'warning', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' },
  info: { icon: 'info', color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200' },
};

export const OverviewScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace } = useContext(AuthContext);
  const [reminders, setReminders] = useState<AiReminderResponse[]>([]);
  const [dismissingId, setDismissingId] = useState<string | null>(null);

  useEffect(() => {
    if (!workspace) return;
    aiApi.getReminders(workspace.id)
      .then(res => setReminders(res.data.data))
      .catch(() => {});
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

  return (
    <div className="w-full min-h-screen bg-[#fdf8ff] pb-16">
      <div className="px-6 py-6 flex flex-col gap-6 max-w-[1600px] w-full mx-auto">
        {/* Welcome Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-['Be_Vietnam_Pro'] text-[24px] font-bold text-[#1b1735]">
                Xin chào, Hoàng Lân 👋
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#E7F7ED] text-[#0E7A3D] text-[11px] font-semibold border border-[#0E7A3D]/20">
                Gói Premium
              </span>
            </div>
            <p className="font-['Inter'] text-[14px] text-[#484555]">
              Tổng quan kinh doanh đa kênh Shopee, TikTok Shop & Website trong ngày 13/10/2026.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/stores')}
              className="h-10 px-4 rounded-lg bg-white border border-[#E4E1F0] text-[#1b1735] font-['Inter'] text-[13px] font-medium hover:bg-[#ebe5ff] transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">storefront</span>
              <span>Quản lý 4 gian hàng</span>
            </button>
            <button
              onClick={() => navigate('/ai-tasks')}
              className="h-10 px-4 rounded-lg bg-[#5B3FD9] text-white font-['Inter'] text-[13px] font-semibold hover:bg-[#431dc1] transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">smart_toy</span>
              <span>Tác vụ AI (3 mới)</span>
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
              <span className="font-['Inter'] text-[13px] font-medium">Doanh thu hôm nay</span>
              <span className="material-symbols-outlined text-[20px] text-[#431dc1]">payments</span>
            </div>
            <div className="mt-3">
              <span className="font-['Be_Vietnam_Pro'] text-[26px] font-bold text-[#1b1735] tabular-nums">
                28.450.000₫
              </span>
              <div className="flex items-center gap-1.5 mt-1 text-[12px] font-['Inter']">
                <span className="text-emerald-600 font-semibold flex items-center">
                  <span className="material-symbols-outlined text-[16px]">trending_up</span> +14.2%
                </span>
                <span className="text-[#6B6785]">so với hôm qua</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#E4E1F0] shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#6B6785]">
              <span className="font-['Inter'] text-[13px] font-medium">Đơn hàng mới</span>
              <span className="material-symbols-outlined text-[20px] text-[#EE4D2D]">shopping_cart</span>
            </div>
            <div className="mt-3">
              <span className="font-['Be_Vietnam_Pro'] text-[26px] font-bold text-[#1b1735] tabular-nums">
                142 đơn
              </span>
              <div className="flex items-center gap-1.5 mt-1 text-[12px] font-['Inter']">
                <span className="text-emerald-600 font-semibold flex items-center">
                  <span className="material-symbols-outlined text-[16px]">trending_up</span> +8 đơn
                </span>
                <span className="text-[#6B6785]">Shopee (89), TikTok (53)</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#E4E1F0] shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#6B6785]">
              <span className="font-['Inter'] text-[13px] font-medium">Tồn kho đồng bộ</span>
              <span className="material-symbols-outlined text-[20px] text-[#12A150]">inventory</span>
            </div>
            <div className="mt-3">
              <span className="font-['Be_Vietnam_Pro'] text-[26px] font-bold text-[#1b1735] tabular-nums">
                532 sản phẩm
              </span>
              <div className="flex items-center gap-1.5 mt-1 text-[12px] font-['Inter']">
                <span className="text-[#0E7A3D] font-semibold">99.2%</span>
                <span className="text-[#6B6785]">kho đồng nhất 3 sàn</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#E4E1F0] shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-[#6B6785]">
              <span className="font-['Inter'] text-[13px] font-medium">Lượt hỏi AI đã dùng</span>
              <span className="material-symbols-outlined text-[20px] text-[#5B3FD9]">psychology</span>
            </div>
            <div className="mt-3">
              <span className="font-['Be_Vietnam_Pro'] text-[26px] font-bold text-[#5B3FD9] tabular-nums">
                118 / 300
              </span>
              <div className="flex items-center gap-1.5 mt-1 text-[12px] font-['Inter']">
                <span className="text-[#5B3FD9] font-medium">Còn 182 lượt</span>
                <span className="text-[#6B6785]">· Reset ngày 01/11</span>
              </div>
            </div>
          </div>
        </div>

        {/* 2-Column Split: Channel Revenue Breakdown & Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Channel Revenue Breakdown */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-[#E4E1F0] p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E4E1F0]">
                <div>
                  <h3 className="font-['Be_Vietnam_Pro'] text-[16px] font-semibold text-[#1b1735]">
                    Phân tích lợi nhuận theo kênh
                  </h3>
                  <p className="font-['Inter'] text-[12px] text-[#6B6785] mt-0.5">
                    Tỷ trọng doanh số & biên lợi nhuận ròng sau phí sàn
                  </p>
                </div>
                <button
                  onClick={() => navigate('/ai-tasks')}
                  className="font-['Inter'] text-[12px] text-[#431dc1] font-semibold hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <span>Xem báo cáo AI</span>
                  <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                </button>
              </div>

              {/* Channel Stats List */}
              <div className="py-5 space-y-4">
                {/* Shopee */}
                <div>
                  <div className="flex items-center justify-between font-['Inter'] text-[13px] mb-1.5">
                    <span className="font-semibold text-[#1b1735] flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#EE4D2D]"></span>
                      Shopee (Official & Outlet)
                    </span>
                    <span className="font-bold text-[#1b1735] tabular-nums">
                      17.650.000₫ <span className="text-[#6B6785] font-normal">(62%)</span>
                    </span>
                  </div>
                  <div className="w-full bg-[#f1ebff] rounded-full h-2 overflow-hidden">
                    <div className="bg-[#EE4D2D] h-2 rounded-full" style={{ width: '62%' }}></div>
                  </div>
                  <span className="font-['Inter'] text-[11px] text-[#6B6785] mt-1 block">
                    Biên lợi nhuận ròng: <strong>24.8%</strong> (Phí sàn ước tính: 1.840.000₫)
                  </span>
                </div>

                {/* TikTok Shop */}
                <div>
                  <div className="flex items-center justify-between font-['Inter'] text-[13px] mb-1.5">
                    <span className="font-semibold text-[#1b1735] flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#161823]"></span>
                      TikTok Shop (22.11 Fashion)
                    </span>
                    <span className="font-bold text-[#1b1735] tabular-nums">
                      8.320.000₫ <span className="text-[#6B6785] font-normal">(29%)</span>
                    </span>
                  </div>
                  <div className="w-full bg-[#f1ebff] rounded-full h-2 overflow-hidden">
                    <div className="bg-[#161823] h-2 rounded-full" style={{ width: '29%' }}></div>
                  </div>
                  <span className="font-['Inter'] text-[11px] text-[#6B6785] mt-1 block">
                    Biên lợi nhuận ròng: <strong>22.1%</strong> (Phí sàn ước tính: 960.000₫)
                  </span>
                </div>

                {/* Website */}
                <div>
                  <div className="flex items-center justify-between font-['Inter'] text-[13px] mb-1.5">
                    <span className="font-semibold text-[#1b1735] flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]"></span>
                      Website (2211.vn)
                    </span>
                    <span className="font-bold text-[#1b1735] tabular-nums">
                      2.480.000₫ <span className="text-[#6B6785] font-normal">(9%)</span>
                    </span>
                  </div>
                  <div className="w-full bg-[#f1ebff] rounded-full h-2 overflow-hidden">
                    <div className="bg-[#F59E0B] h-2 rounded-full" style={{ width: '9%' }}></div>
                  </div>
                  <span className="font-['Inter'] text-[11px] text-[#6B6785] mt-1 block">
                    Biên lợi nhuận ròng: <strong>38.5%</strong> (Không phí sàn trung gian)
                  </span>
                </div>
              </div>
            </div>

            {/* AI Assistant Quick Tool Banner */}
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
                onClick={() => navigate('/ai-tasks')}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#E4E1F0] text-[#431dc1] font-['Inter'] text-[12px] font-semibold hover:bg-white/80 transition-colors cursor-pointer"
              >
                Dùng thử
              </button>
            </div>
          </div>

          {/* Quick Channels Status Card */}
          <div className="bg-white rounded-xl border border-[#E4E1F0] p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[#E4E1F0]">
                <h3 className="font-['Be_Vietnam_Pro'] text-[16px] font-semibold text-[#1b1735]">
                  Trạng thái 4 gian hàng
                </h3>
                <button
                  onClick={() => navigate('/stores')}
                  className="font-['Inter'] text-[12px] text-[#431dc1] font-medium hover:underline cursor-pointer"
                >
                  Chi tiết
                </button>
              </div>

              <div className="py-3 divide-y divide-[#E4E1F0]/60 space-y-3 font-['Inter'] text-[13px]">
                <div className="pt-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span className="font-medium text-[#1b1735]">Shopee Official</span>
                  </div>
                  <span className="text-emerald-700 font-semibold text-[12px]">Đồng bộ OK</span>
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                    <span className="font-medium text-[#1b1735]">Shopee Outlet</span>
                  </div>
                  <span className="text-[#8A5A00] font-semibold text-[12px]">Hết hạn login</span>
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#5B3FD9] animate-spin"></span>
                    <span className="font-medium text-[#1b1735]">TikTok Shop</span>
                  </div>
                  <span className="text-[#5B3FD9] font-semibold text-[12px]">Đang đồng bộ 78%</span>
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-red-500"></span>
                    <span className="font-medium text-[#1b1735]">Website 2211.vn</span>
                  </div>
                  <span className="text-[#B42318] font-semibold text-[12px]">Lỗi timeout</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-[#E4E1F0]">
              <button
                onClick={() => navigate('/stores')}
                className="w-full py-2 rounded-lg bg-[#5B3FD9] text-white font-['Inter'] text-[13px] font-semibold hover:bg-[#431dc1] transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">sync</span>
                <span>Xử lý kết nối gian hàng</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
