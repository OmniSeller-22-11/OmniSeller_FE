import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { billingApi, PlanResponse, SubscriptionResponse } from '../api/billingApi';
import { shopApi, ShopResponseDto } from '../api/shopApi';
import { useAuth } from '../hooks/useAuth';

export const SettingsPlansScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace } = useAuth();
  const [plans, setPlans] = useState<PlanResponse[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [shops, setShops] = useState<ShopResponseDto[]>([]);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    targetPlan: string;
    price: string;
    isDowngrade?: boolean;
  }>({
    isOpen: false,
    targetPlan: 'Highclass',
    price: '1.499.000₫',
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const currentPlan = subscription?.planCode || 'premium';

  useEffect(() => {
    if (!workspace) return;
    Promise.all([
      billingApi.getAllPlans(),
      billingApi.getSubscription(workspace.id),
    ])
      .then(([plansRes, subRes]) => {
        setPlans(plansRes.data.data);
        setSubscription(subRes.data.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [workspace]);

  const formatPrice = (amount: number) => amount.toLocaleString('vi-VN') + '₫';

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleOpenConfirm = (targetPlan: string) => {
    const plan = plans.find(p => p.code === targetPlan.toLowerCase());
    const price = plan ? formatPrice(plan.priceMonthly) + '/tháng' : '';
    const planOrder = ['standard', 'premium', 'highclass'];
    const isDowngrade = planOrder.indexOf(targetPlan.toLowerCase()) < planOrder.indexOf(currentPlan);
    setConfirmModal({ isOpen: true, targetPlan, price, isDowngrade });
  };

  const handleExecutePlanChange = async () => {
    if (!workspace) return;
    const plan = plans.find(p => p.code === confirmModal.targetPlan.toLowerCase());
    if (!plan) return;
    try {
      const res = await billingApi.changePlan(workspace.id, plan.id);
      setSubscription(res.data.data);
      setConfirmModal(prev => ({ ...prev, isOpen: false }));
      showToast(`Đã chuyển đổi sang gói ${confirmModal.targetPlan} thành công!`);
    } catch {
      showToast('Không thể thay đổi gói. Vui lòng thử lại.');
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#fdf8ff] pb-16">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#211D3B] text-white px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2 font-['Inter'] text-[13px] animate-in fade-in slide-in-from-top-2">
          <span className="material-symbols-outlined text-[18px] text-[#12A150]">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Section Header & Navigation Tabs */}
      <div className="w-full px-6 pt-6 bg-[#fdf8ff]">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col gap-1 pb-4">
            <div className="flex items-center gap-2 text-[#6B6785] font-['Inter'] text-[12px]">
              <span>Hệ thống</span>
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              <span>Cài đặt</span>
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              <span className="text-[#431dc1] font-medium">Gói dịch vụ & Bản quyền</span>
            </div>
            <h1 className="font-['Be_Vietnam_Pro'] text-[28px] text-[#1b1735] font-bold">
              Cài đặt hệ thống
            </h1>
          </div>

          <nav aria-label="Cài đặt tabs" className="flex items-center gap-8 border-b border-[#E4E1F0]">
            <button
              onClick={() => navigate('/settings/staff')}
              className="pb-3 text-[#484555] hover:text-[#1b1735] font-['Inter'] text-[14px] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">badge</span>
              <span>Nhân viên</span>
            </button>
            <button
              aria-current="page"
              className="pb-3 text-[#431dc1] font-semibold font-['Inter'] text-[14px] border-b-2 border-[#431dc1] -mb-px flex items-center gap-1.5 cursor-default"
            >
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                workspace_premium
              </span>
              <span>Gói dịch vụ</span>
            </button>
            <button
              onClick={() => navigate('/settings/activity')}
              className="pb-3 text-[#484555] hover:text-[#1b1735] font-['Inter'] text-[14px] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">history</span>
              <span>Nhật ký hoạt động</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Main Content Space */}
      <div className="w-full px-6 py-8 space-y-8 max-w-[1440px] mx-auto">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-3 border-[#431dc1] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
        <div className="space-y-6">
          {/* Thẻ gói hiện tại */}
          <div className="bg-white rounded-xl border border-[#E4E1F0] p-6 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-[#E4E1F0]">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <h2 className="font-['Be_Vietnam_Pro'] text-[28px] text-[#1b1735] font-bold">
                    Gói {subscription?.planName || currentPlan}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full font-['Inter'] text-[12px] bg-[#E7F7ED] text-[#0E7A3D] border border-[#0E7A3D]/20 flex items-center gap-1.5 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0E7A3D] inline-block"></span>
                    Đang sử dụng
                  </span>
                </div>
                <p className="font-['Inter'] text-[14px] text-[#484555]">
                  Tự động hóa bán hàng đa kênh, báo cáo thông minh và kiểm soát tồn kho realtime.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-[#f7f1ff] p-4 rounded-xl">
                <div className="space-y-0.5">
                  <span className="font-['Inter'] text-[12px] text-[#6B6785] block">
                    Chu kỳ thanh toán
                  </span>
                  <p className="font-['Inter'] text-[14px] font-semibold text-[#1b1735]">
                    {subscription?.currentPeriodEnd
                      ? <>Hạn đến {new Date(subscription.currentPeriodEnd).toLocaleDateString('vi-VN')}</>
                      : 'Đang tải...'}
                  </p>
                  <span className="font-['Inter'] text-[11px] text-[#6B6785] block leading-tight">
                    Tự động nhắc gia hạn trước 7 ngày
                  </span>
                </div>
                <div className="h-8 w-px bg-[#E4E1F0] hidden sm:block"></div>
                <button
                  onClick={() => {
                    const el = document.getElementById('compare-plans-section');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-4 h-8 shrink-0 whitespace-nowrap rounded-lg border border-[#431dc1] text-[#431dc1] font-['Inter'] text-[14px] hover:bg-[#ebe5ff] transition-all font-medium cursor-pointer"
                  type="button"
                >
                  Đổi gói
                </button>
              </div>
            </div>

            {/* 3 Progress Bars */}
            <div className="pt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Stat 1 */}
              <div className="bg-[#f7f1ff]/60 p-4 rounded-xl space-y-2 border border-[#E4E1F0]/60">
                <div className="flex items-center justify-between">
                  <span className="font-['Inter'] text-[12px] text-[#484555] font-medium flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">storefront</span>
                    Gian hàng kết nối
                  </span>
                  <span className="font-['Inter'] text-[14px] font-semibold text-[#1b1735] tabular-nums">
                    {shops.length} / 5 <span className="text-[#6B6785] font-normal">({Math.round(shops.length / 5 * 100)}%)</span>
                  </span>
                </div>
                <div className="w-full bg-[#e5deff] rounded-full h-2 overflow-hidden">
                  <div className="bg-[#431dc1] h-2 rounded-full transition-all duration-500" style={{ width: `${Math.round(shops.length / 5 * 100)}%` }}></div>
                </div>
                <div className="flex justify-between font-['Inter'] text-[11px] text-[#6B6785]">
                  <span>{shops.length > 0 ? shops.map(s => s.shopName).join(', ') : 'Chưa kết nối'}</span>
                  <span>Còn trống {Math.max(0, 5 - shops.length)} gian</span>
                </div>
              </div>

              {/* Stat 2 */}
              <div className="bg-[#f7f1ff]/60 p-4 rounded-xl space-y-2 border border-[#E4E1F0]/60">
                <div className="flex items-center justify-between">
                  <span className="font-['Inter'] text-[12px] text-[#484555] font-medium flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">group</span>
                    Tài khoản nhân viên
                  </span>
                  <span className="font-['Inter'] text-[14px] font-semibold text-[#1b1735] tabular-nums">
                    2 / 3 <span className="text-[#6B6785] font-normal">(66%)</span>
                  </span>
                </div>
                <div className="w-full bg-[#e5deff] rounded-full h-2 overflow-hidden">
                  <div className="bg-[#431dc1] h-2 rounded-full transition-all duration-500" style={{ width: '66%' }}></div>
                </div>
                <div className="flex justify-between font-['Inter'] text-[11px] text-[#6B6785]">
                  <span>Đang dùng 2 vị trí</span>
                  <span>Còn trống 1</span>
                </div>
              </div>

              {/* Stat 3 */}
              <div className="bg-[#f7f1ff]/60 p-4 rounded-xl space-y-2 border border-[#E4E1F0]/60">
                <div className="flex items-center justify-between">
                  <span className="font-['Inter'] text-[12px] text-[#484555] font-medium flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">psychology</span>
                    Lượt hỏi Trợ lý AI
                  </span>
                  <span className="font-['Inter'] text-[14px] font-semibold text-[#1b1735] tabular-nums">
                    {subscription ? `${subscription.aiUsedCount} / ${subscription.aiQuotaMonthly}` : '...'} <span className="text-[#6B6785] font-normal">({subscription ? Math.round((subscription.aiUsedCount / subscription.aiQuotaMonthly) * 100) : 0}%)</span>
                  </span>
                </div>
                <div className="w-full bg-[#e5deff] rounded-full h-2 overflow-hidden">
                  <div className="bg-[#431dc1] h-2 rounded-full transition-all duration-500" style={{ width: `${subscription ? Math.round((subscription.aiUsedCount / subscription.aiQuotaMonthly) * 100) : 0}%` }}></div>
                </div>
                <div className="flex justify-between font-['Inter'] text-[11px] text-[#6B6785]">
                  <span>{subscription?.aiQuotaResetDate ? `Reset ngày ${new Date(subscription.aiQuotaResetDate).toLocaleDateString('vi-VN')}` : ''}</span>
                  <span>{subscription ? `Còn ${subscription.aiQuotaMonthly - subscription.aiUsedCount} lượt` : ''}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bảng so sánh 3 gói chi tiết */}
          <div className="bg-white rounded-xl border border-[#E4E1F0] overflow-hidden shadow-sm" id="compare-plans-section">
            <div className="p-6 border-b border-[#E4E1F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-['Be_Vietnam_Pro'] text-[20px] text-[#1b1735] font-semibold">
                  Bảng so sánh chi tiết tính năng
                </h3>
                <p className="font-['Inter'] text-[12px] text-[#484555]">
                  Lựa chọn cấu hình phù hợp với quy mô doanh nghiệp bán hàng đa kênh
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E4E1F0] bg-[#f7f1ff]/40">
                    <th className="py-4 px-6 w-2/5 font-['Inter'] text-[14px] text-[#484555] font-semibold">
                      TÍNH NĂNG HỆ THỐNG
                    </th>
                    <th className="py-4 px-4 text-center w-1/5 font-['Inter'] text-[14px] text-[#1b1735]">
                      <div className="font-['Be_Vietnam_Pro'] text-[16px] text-[#1b1735] font-semibold">
                        Standard
                      </div>
                      <span className="font-['Inter'] text-[12px] text-[#6B6785] font-medium block">
                        299.000₫/tháng
                      </span>
                    </th>
                    <th className="py-4 px-4 text-center w-1/5 bg-[#431dc1]/5 border-x border-t border-[#431dc1] text-[#431dc1] relative">
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#431dc1] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                        Gói hiện tại
                      </span>
                      <div className="font-['Be_Vietnam_Pro'] text-[16px] text-[#431dc1] font-bold">
                        Premium
                      </div>
                      <span className="font-['Inter'] text-[12px] text-[#431dc1] font-semibold block">
                        699.000₫/tháng
                      </span>
                    </th>
                    <th className="py-4 px-4 text-center w-1/5 font-['Inter'] text-[14px] text-[#1b1735]">
                      <div className="font-['Be_Vietnam_Pro'] text-[16px] text-[#1b1735] font-semibold">
                        Highclass
                      </div>
                      <span className="font-['Inter'] text-[12px] text-[#6B6785] font-medium block">
                        1.499.000₫/tháng
                      </span>
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E4E1F0] font-['Inter'] text-[14px]">
                  <tr className="hover:bg-[#f7f1ff]/30 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-[#1b1735]">Quản lý gian hàng</td>
                    <td className="py-3.5 px-4 text-center font-semibold text-[#1b1735]">2</td>
                    <td className="py-3.5 px-4 text-center font-bold text-[#431dc1] bg-[#431dc1]/5 border-x border-[#431dc1]">5</td>
                    <td className="py-3.5 px-4 text-center font-semibold text-[#1b1735]">10</td>
                  </tr>
                  <tr className="hover:bg-[#f7f1ff]/30 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-[#1b1735]">Nhân viên</td>
                    <td className="py-3.5 px-4 text-center font-semibold text-[#1b1735]">1</td>
                    <td className="py-3.5 px-4 text-center font-bold text-[#431dc1] bg-[#431dc1]/5 border-x border-[#431dc1]">3</td>
                    <td className="py-3.5 px-4 text-center font-semibold text-emerald-600">Không giới hạn</td>
                  </tr>
                  <tr className="hover:bg-[#f7f1ff]/30 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-[#1b1735]">Lượt hỏi AI</td>
                    <td className="py-3.5 px-4 text-center font-semibold text-[#1b1735]">50</td>
                    <td className="py-3.5 px-4 text-center font-bold text-[#431dc1] bg-[#431dc1]/5 border-x border-[#431dc1]">300</td>
                    <td className="py-3.5 px-4 text-center font-semibold text-[#1b1735]">1.000</td>
                  </tr>
                  <tr className="hover:bg-[#f7f1ff]/30 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-[#1b1735]">Tần suất đồng bộ</td>
                    <td className="py-3.5 px-4 text-center text-[#6B6785] font-medium">60 phút</td>
                    <td className="py-3.5 px-4 text-center font-bold text-[#431dc1] bg-[#431dc1]/5 border-x border-[#431dc1]">15 phút</td>
                    <td className="py-3.5 px-4 text-center text-[#1b1735] font-semibold">15 phút</td>
                  </tr>
                  <tr className="hover:bg-[#f7f1ff]/30 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-[#1b1735]">Đăng sản phẩm</td>
                    <td className="py-3.5 px-4 text-center text-emerald-600 font-bold">
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-[#431dc1] font-bold bg-[#431dc1]/5 border-x border-[#431dc1]">
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-emerald-600 font-bold">
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    </td>
                  </tr>
                  <tr className="hover:bg-[#f7f1ff]/30 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-[#1b1735]">Kiểm tra nội dung AI</td>
                    <td className="py-3.5 px-4 text-center text-[#6B6785]/40">
                      <span className="material-symbols-outlined text-[20px]">horizontal_rule</span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-[#431dc1] font-bold bg-[#431dc1]/5 border-x border-[#431dc1]">
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-emerald-600 font-bold">
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    </td>
                  </tr>
                  <tr className="hover:bg-[#f7f1ff]/30 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-[#1b1735]">Định giá thông minh</td>
                    <td className="py-3.5 px-4 text-center text-[#6B6785]/40">
                      <span className="material-symbols-outlined text-[20px]">horizontal_rule</span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-[#431dc1] font-bold bg-[#431dc1]/5 border-x border-[#431dc1]">
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-emerald-600 font-bold">
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    </td>
                  </tr>
                  <tr className="hover:bg-[#f7f1ff]/30 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-[#1b1735]">Báo cáo chuyên sâu</td>
                    <td className="py-3.5 px-4 text-center text-[#6B6785]/40">
                      <span className="material-symbols-outlined text-[20px]">horizontal_rule</span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-[#431dc1] font-bold bg-[#431dc1]/5 border-x border-[#431dc1]">
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-emerald-600 font-bold">
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    </td>
                  </tr>
                  <tr className="hover:bg-[#f7f1ff]/30 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-[#1b1735]">Tối ưu Quảng cáo AI</td>
                    <td className="py-3.5 px-4 text-center text-[#6B6785]/40">
                      <span className="material-symbols-outlined text-[20px]">horizontal_rule</span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-[#6B6785]/40 bg-[#431dc1]/5 border-x border-[#431dc1]">
                      <span className="material-symbols-outlined text-[20px]">horizontal_rule</span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-emerald-600 font-bold">
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    </td>
                  </tr>
                  <tr className="hover:bg-[#f7f1ff]/30 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-[#1b1735]">Khuyến mãi & Flash-sale</td>
                    <td className="py-3.5 px-4 text-center text-[#6B6785]/40">
                      <span className="material-symbols-outlined text-[20px]">horizontal_rule</span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-[#6B6785]/40 bg-[#431dc1]/5 border-x border-[#431dc1]">
                      <span className="material-symbols-outlined text-[20px]">horizontal_rule</span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-emerald-600 font-bold">
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    </td>
                  </tr>
                </tbody>

                <tfoot>
                  <tr className="bg-[#f7f1ff]/30 border-t border-[#E4E1F0]">
                    <td className="py-4 px-6 font-['Inter'] text-[14px] text-[#484555] font-medium">
                      Thao tác gói
                    </td>
                    <td className="py-4 px-4 text-center">
                      <button
                        onClick={() => handleOpenConfirm('Standard')}
                        className="h-10 px-4 rounded-lg border border-[#E4E1F0] text-[#1b1735] hover:bg-[#ebe5ff] font-['Inter'] text-[14px] font-medium transition-colors cursor-pointer active:scale-98"
                        type="button"
                      >
                        Hạ về gói này
                      </button>
                    </td>
                    <td className="py-4 px-4 text-center bg-[#431dc1]/5 border-x border-b border-[#431dc1]">
                      <button
                        className="h-10 px-4 rounded-lg bg-[#431dc1]/10 text-[#431dc1] font-['Inter'] text-[14px] font-bold cursor-default"
                        disabled
                        type="button"
                      >
                        Đang sử dụng
                      </button>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <button
                        onClick={() => handleOpenConfirm('Highclass')}
                        className="h-10 px-4 rounded-lg bg-[#431dc1] text-white font-['Inter'] text-[14px] shadow-sm hover:bg-[#5b3fd9] font-medium transition-colors cursor-pointer active:scale-98"
                        type="button"
                      >
                        Nâng cấp Highclass
                      </button>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 bg-[#312c4b]/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-[#E4E1F0]">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#431dc1]">
                  {confirmModal.isDowngrade ? 'published_with_changes' : 'upgrade'}
                </span>
                <h3 className="font-['Be_Vietnam_Pro'] font-bold text-[18px] text-[#1b1735]">
                  Xác nhận chuyển sang gói {confirmModal.targetPlan}
                </h3>
              </div>
              <button
                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                className="text-[#6B6785] hover:text-[#1b1735] p-1"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <p className="font-['Inter'] text-[14px] text-[#484555] leading-relaxed">
              {confirmModal.isDowngrade ? (
                <span>
                  Bạn đang chuẩn bị hạ gói từ <strong>{currentPlan}</strong> về <strong>Standard</strong> ({confirmModal.price}). Số gian hàng tối đa sẽ giảm từ 5 xuống 2, tính năng kiểm tra AI và định giá tự động sẽ bị khóa tạm thời.
                </span>
              ) : (
                <span>
                  Bạn sẽ được nâng cấp lên gói <strong>Highclass</strong> ({confirmModal.price}) với 10 gian hàng, không giới hạn tài khoản nhân viên và mở khóa tối ưu Quảng cáo AI.
                </span>
              )}
            </p>

            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 rounded-lg bg-[#f7f1ff] text-[#484555] font-['Inter'] text-[13px] font-medium"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleExecutePlanChange}
                className="px-4 py-2 rounded-lg bg-[#5B3FD9] text-white font-['Inter'] text-[13px] font-semibold hover:bg-[#431dc1] transition-colors"
              >
                Xác nhận thay đổi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
