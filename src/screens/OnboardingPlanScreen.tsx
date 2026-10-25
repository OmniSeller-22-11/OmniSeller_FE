import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { billingApi, PlanResponse } from '../api/billingApi';
import { useAuth } from '../hooks/useAuth';

export const OnboardingPlanScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace } = useAuth();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annually'>('monthly');
  const [plans, setPlans] = useState<PlanResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    billingApi.getAllPlans()
      .then(res => setPlans(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const getPlan = (code: string) => plans.find(p => p.code === code);
  const formatPrice = (amount: number) => amount.toLocaleString('vi-VN') + '₫';

  const handleChoose = async (planCode: string) => {
    const plan = getPlan(planCode);
    if (!plan || !workspace) return;
    try {
      await billingApi.changePlan(workspace.id, plan.id);
    } catch {
      // silently continue
    }
    navigate('/onboarding/connect');
  };

  return (
    <div className="w-full min-h-screen bg-surface flex flex-col justify-center items-center py-8">
      <div className="relative w-full max-w-7xl mx-auto px-6 py-6 md:py-10 flex flex-col items-center">
        {/* Top Bar: Logo & Onboarding Stepper Header */}
        <header className="w-full flex flex-col md:flex-row items-center justify-between gap-6 pb-6">
          {/* Logo OmniSeller */}
          <div
            onClick={() => navigate('/overview')}
            className="flex items-center gap-3 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-[20px] shadow-sm select-none">
              O
            </div>
            <div className="flex flex-col">
              <span className="font-heading text-[18px] font-bold text-on-surface leading-none tracking-tight">
                OmniSeller
              </span>
              <span className=" text-[11px] text-secondary mt-0.5 tracking-wide leading-none">
                AI Commerce OS
              </span>
            </div>
          </div>

          {/* Stepper Progress Tracker (Step 2 of 3) */}
          <nav aria-label="Tiến trình thiết lập" className="w-full md:w-auto">
            <ol className="flex items-center justify-center space-x-2 md:space-x-3">
              <li
                onClick={() => navigate('/register')}
                className="flex items-center gap-2 cursor-pointer hover:opacity-80"
              >
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-success/15 text-success">
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'wght' 700" }}>
                    check
                  </span>
                </span>
                <span className=" text-[14px] text-on-surface font-medium hidden sm:inline">
                  1. Tài khoản
                </span>
              </li>
              <li aria-hidden="true" className="w-8 md:w-10 h-[2px] bg-primary"></li>
              <li aria-current="step" className="flex items-center gap-2">
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-primary text-white  text-[14px] shadow-sm font-semibold">
                  2
                </span>
                <span className=" text-[14px] text-primary font-semibold">
                  2. Chọn gói
                </span>
              </li>
              <li aria-hidden="true" className="w-8 md:w-10 h-[2px] bg-outline-variant"></li>
              <li
                onClick={() => navigate('/onboarding/connect')}
                className="flex items-center gap-2 cursor-pointer hover:opacity-80"
              >
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-surface-container-high text-secondary  text-[14px]">
                  3
                </span>
                <span className=" text-[14px] text-secondary hidden sm:inline">
                  3. Kết nối gian hàng
                </span>
              </li>
            </ol>
          </nav>
        </header>

        {/* Main Title & Billing Selector */}
        <section className="w-full text-center max-w-2xl mt-4 mb-10 flex flex-col items-center">
          <h1 className="font-heading text-[28px] font-bold text-on-surface tracking-tight">
            Chọn gói phù hợp với shop của bạn
          </h1>
          <p className=" text-[14px] text-on-surface-variant mt-2 max-w-xl">
            Nâng cấp hoặc đổi gói bất kỳ lúc nào. Hỗ trợ đầy đủ cho Shopee, TikTok Shop và Website.
          </p>

          {/* Billing Cycle Toggle */}
          <div className="mt-8 inline-flex items-center bg-surface-container-high p-1 rounded-full relative">
            <button
              className={`px-5 py-1.5 rounded-full  text-[14px] transition-all duration-200 cursor-pointer ${
                billingCycle === 'monthly'
                  ? 'bg-primary text-white shadow-sm font-medium'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
              onClick={() => setBillingCycle('monthly')}
              type="button"
            >
              Theo tháng
            </button>
            <button
              className={`px-5 py-1.5 rounded-full  text-[14px] transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                billingCycle === 'annually'
                  ? 'bg-primary text-white shadow-sm font-medium'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
              onClick={() => setBillingCycle('annually')}
              type="button"
            >
              <span>Theo năm</span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold leading-tight ${
                billingCycle === 'annually' ? 'bg-white/20 text-white' : 'bg-surface-container-highest text-primary'
              }`}>
                Tiết kiệm 2 tháng
              </span>
            </button>
          </div>
        </section>

        {/* Pricing Grid: 3 Packages */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
        <section className="w-full grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch pt-2">
          {/* Gói 1: Standard */}
          <article className="bg-white rounded-xl p-6 lg:p-7 flex flex-col justify-between shadow-sm relative transition-all duration-200 hover:shadow-md border border-outline-variant/40 h-full">
            <div className="flex flex-col flex-1">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-[20px] text-on-surface font-semibold">
                  Standard
                </h2>
              </div>
              <p className=" text-[12px] text-on-surface-variant mt-2 min-h-[38px]">
                Phù hợp chủ shop mới bắt đầu bán lẻ đa kênh
              </p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="font-heading text-[28px] text-on-surface font-bold tabular-nums">
                  {getPlan('standard') ? formatPrice(getPlan('standard')!.priceMonthly) : '...'}
                </span>
                <span className=" text-[12px] text-secondary">/ tháng</span>
              </div>
              <div className="mt-6 pt-6 border-t border-outline-variant/30 flex-1">
                <ul className="space-y-3" role="list">
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">2 gian hàng</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">1 nhân viên</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">50 lượt hỏi AI/tháng</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">Tần suất đồng bộ 60 phút</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">Đăng sản phẩm chuẩn sàn</span>
                  </li>
                </ul>
              </div>
            </div>
            <button
              onClick={() => handleChoose('standard')}
              className="mt-8 w-full h-10 px-4 rounded-lg bg-white text-primary border border-primary  text-[14px] hover:bg-surface-container-low transition-colors duration-150 flex items-center justify-center shrink-0 font-medium cursor-pointer active:scale-98"
              type="button"
            >
              Chọn gói Standard
            </button>
          </article>

          {/* Gói 2: Premium (HIGHLIGHT) */}
          <article className="bg-white rounded-xl p-6 lg:p-7 flex flex-col justify-between relative shadow-md transition-all duration-200 border-2 border-primary h-full">
            <div className="absolute -top-3.5 left-1/2 transform -translate-x-1/2">
              <span className="px-3.5 py-1 rounded-full bg-primary text-white  text-[12px] shadow-sm tracking-wide font-medium">
                Phổ biến nhất
              </span>
            </div>
            <div className="flex flex-col flex-1">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-[20px] text-primary font-bold">
                  Premium
                </h2>
                <span className="material-symbols-outlined text-primary text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  auto_awesome
                </span>
              </div>
              <p className=" text-[12px] text-on-surface-variant mt-2 min-h-[38px]">
                Dành cho shop đang tăng trưởng, cần AI hỗ trợ vận hành
              </p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="font-heading text-[28px] text-primary tabular-nums font-bold">
                  {getPlan('premium') ? formatPrice(getPlan('premium')!.priceMonthly) : '...'}
                </span>
                <span className=" text-[12px] text-secondary">/ tháng</span>
              </div>
              <div className="mt-6 pt-6 border-t border-outline-variant/30 flex-1">
                <ul className="space-y-3" role="list">
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">5 gian hàng kết nối</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">3 tài khoản nhân viên</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">300 lượt hỏi Trợ lý AI/tháng</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">Tần suất đồng bộ 15 phút</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">Đăng sản phẩm & Kiểm tra nội dung AI</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">Định giá thông minh & Báo cáo chuyên sâu</span>
                  </li>
                </ul>
              </div>
            </div>
            <button
              onClick={() => handleChoose('premium')}
              className="mt-8 w-full h-10 px-4 rounded-lg bg-primary text-white shadow  text-[14px] hover:bg-primary-container transition-colors duration-150 flex items-center justify-center gap-1.5 shrink-0 font-medium cursor-pointer active:scale-98"
              type="button"
            >
              Chọn gói Premium
            </button>
          </article>

          {/* Gói 3: Highclass */}
          <article className="bg-white rounded-xl p-6 lg:p-7 flex flex-col justify-between shadow-sm relative transition-all duration-200 hover:shadow-md border border-outline-variant/40 h-full">
            <div className="flex flex-col flex-1">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-[20px] text-on-surface font-semibold">
                  Highclass
                </h2>
              </div>
              <p className=" text-[12px] text-on-surface-variant mt-2 min-h-[38px]">
                Dành cho doanh nghiệp bán hàng quy mô lớn và chuỗi gian hàng
              </p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="font-heading text-[28px] text-on-surface tabular-nums font-bold">
                  {getPlan('highclass') ? formatPrice(getPlan('highclass')!.priceMonthly) : '...'}
                </span>
                <span className=" text-[12px] text-secondary">/ tháng</span>
              </div>
              <div className="mt-6 pt-6 border-t border-outline-variant/30 flex-1">
                <ul className="space-y-3" role="list">
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">10 gian hàng kết nối</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">Nhân viên không giới hạn</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">1.000 lượt hỏi Trợ lý AI/tháng</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">Tần suất đồng bộ 15 phút</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">Tất cả tính năng của Premium</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-success text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                    <span className=" text-[14px] text-on-surface">Tối ưu Quảng cáo AI & Khuyến mãi</span>
                  </li>
                </ul>
              </div>
            </div>
            <button
              onClick={() => handleChoose('highclass')}
              className="mt-8 w-full h-10 px-4 rounded-lg bg-white text-primary border border-primary  text-[14px] hover:bg-surface-container-low transition-colors duration-150 flex items-center justify-center shrink-0 font-medium cursor-pointer active:scale-98"
              type="button"
            >
              Chọn gói Highclass
            </button>
          </article>
        </section>
        )}

        {/* Bottom Link: Compare all plans */}
        <footer className="mt-12 mb-4 flex flex-col items-center">
          <button
            onClick={() => navigate('/settings/plans')}
            className="inline-flex items-center gap-1.5  text-[14px] text-primary font-medium hover:underline p-2 rounded-lg transition-colors cursor-pointer"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">table_rows</span>
            <span>So sánh chi tiết các gói</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </button>
          <div className="mt-2 flex items-center justify-center gap-1 text-secondary  text-[12px]">
            <span className="material-symbols-outlined text-[15px] text-success">check</span>
            <span>Hệ thống tự động lưu tiến trình thiết lập của bạn</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
