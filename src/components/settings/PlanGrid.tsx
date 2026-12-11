import React from 'react';
import type { BillingCycle, PlanResponse } from '../../api/billingApi';
import { formatCount, formatVnd } from '../../utils/format';

export const PLAN_ORDER = ['standard', 'premium', 'highclass'];

export const PLAN_FEATURES: Array<{ flag: string; label: string }> = [
  { flag: 'product', label: 'Kho sản phẩm chung cho mọi kênh' },
  { flag: 'content_check', label: 'Kiểm tra nội dung theo luật sàn' },
  { flag: 'pricing', label: 'Tính lợi nhuận P&L từng đơn' },
  { flag: 'report', label: 'Báo cáo doanh thu, lợi nhuận' },
  { flag: 'ads', label: 'Theo dõi ROAS quảng cáo' },
  { flag: 'promotion', label: 'Tạo voucher, flash sale, combo' },
];

const TAGLINE: Record<string, string> = {
  standard: 'Cho shop mới bắt đầu bán trên 1 đến 2 kênh',
  premium: 'Cho shop đang tăng trưởng, cần biết lãi thật',
  highclass: 'Cho đội bán hàng chạy quảng cáo đều đặn',
};

interface PlanGridProps {
  plans: PlanResponse[];
  currentCode?: string | null;
  highlightCode?: string;
  className?: string;
  cycle?: BillingCycle;
  renderAction: (plan: PlanResponse, isCurrent: boolean, upgrade: boolean) => React.ReactNode;
}

export function yearlySavings(plan: PlanResponse): number {
  return Math.max(0, plan.priceMonthly * 12 - plan.priceYearly);
}

export const PlanGrid: React.FC<PlanGridProps> = ({ plans, currentCode, highlightCode, className = '', cycle = 'monthly', renderAction }) => {
  const currentIndex = currentCode ? PLAN_ORDER.indexOf(currentCode) : -1;
  const ordered = plans.filter((plan) => PLAN_ORDER.includes(plan.code)).sort((a, b) => PLAN_ORDER.indexOf(a.code) - PLAN_ORDER.indexOf(b.code));
  return (
    <>
      <ul className={`grid gap-4 lg:grid-cols-3 ${className}`}>
        {ordered.map((plan) => {
          const isCurrent = plan.code === currentCode;
          const highlighted = isCurrent || (!currentCode && plan.code === highlightCode);
          const upgrade = PLAN_ORDER.indexOf(plan.code) > currentIndex;
          const badge = isCurrent ? 'Đang dùng' : !currentCode && plan.code === highlightCode ? 'Nhiều shop chọn nhất' : null;
          return (
            <li
              key={plan.id}
              className={`relative flex flex-col rounded-[24px] p-6 border bg-white ${
                highlighted ? 'border-brand-ink shadow-[0_24px_50px_-34px_rgba(20,20,20,0.6)]' : 'border-brand-line'
              }`}
            >
              {badge && <span className="absolute -top-3 left-6 h-6 px-3 rounded-full bg-brand-ink text-brand-paper text-[12px] font-semibold flex items-center">{badge}</span>}
              <h3 className="font-display text-[22px] font-bold tracking-[-0.02em] text-brand-ink">{plan.name}</h3>
              <p className="mt-1 text-[14px] text-brand-muted min-h-[42px]">{TAGLINE[plan.code] ?? ''}</p>
              <p className="mt-4 flex items-baseline gap-1">
                <span className="font-display text-[32px] font-extrabold tracking-[-0.035em] text-brand-ink tabular-nums">
                  {formatVnd(cycle === 'yearly' ? plan.priceYearly : plan.priceMonthly)}
                </span>
                <span className="text-[14px] text-brand-muted">{cycle === 'yearly' ? '/năm' : '/tháng'}</span>
              </p>
              {cycle === 'yearly' && plan.priceMonthly > 0 && (
                <div className="mt-1 text-[13px] leading-[19px]">
                  <p className="text-brand-muted">Tương đương {formatVnd(Math.round(plan.priceYearly / 12))}/tháng</p>
                  {yearlySavings(plan) > 0 && <p className="font-semibold text-success">Tiết kiệm {formatVnd(yearlySavings(plan))} so với trả tháng</p>}
                </div>
              )}
              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 rounded-[16px] bg-brand-paper px-4 py-3.5 text-[13px]">
                <div>
                  <dt className="text-brand-muted">Gian hàng</dt>
                  <dd className="font-semibold text-brand-ink tabular-nums">{plan.maxShops < 0 ? 'Không giới hạn' : plan.maxShops}</dd>
                </div>
                <div>
                  <dt className="text-brand-muted">Nhân viên</dt>
                  <dd className="font-semibold text-brand-ink tabular-nums">{plan.maxStaff < 0 ? 'Không giới hạn' : plan.maxStaff}</dd>
                </div>
                <div>
                  <dt className="text-brand-muted">Lượt AI mỗi tháng</dt>
                  <dd className="font-semibold text-brand-ink tabular-nums">{formatCount(plan.aiQuotaMonthly)}</dd>
                </div>
                <div>
                  <dt className="text-brand-muted">Đồng bộ API</dt>
                  <dd className="font-semibold text-brand-ink tabular-nums">mỗi {plan.syncIntervalMin} phút*</dd>
                </div>
              </dl>
              <ul className="mt-5 flex flex-col gap-2.5 flex-1">
                {PLAN_FEATURES.map((feature) => {
                  const included = plan.featureFlags.includes(feature.flag);
                  return (
                    <li key={feature.flag} className={`flex items-start gap-2.5 text-[14px] ${included ? 'text-brand-ink' : 'text-brand-muted/70'}`}>
                      <span className={`mt-0.5 w-5 h-5 shrink-0 rounded-full flex items-center justify-center ${included ? 'bg-success text-white' : 'bg-brand-sand text-brand-muted'}`}>
                        <span className="material-symbols-outlined text-[14px]">{included ? 'check' : 'remove'}</span>
                      </span>
                      <span className={included ? '' : 'line-through decoration-brand-muted/40'}>{feature.label}</span>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-6">{renderAction(plan, isCurrent, upgrade)}</div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[13px] text-brand-muted">
        * Đồng bộ qua API bật khi Shopee, TikTok Shop cấp quyền cho 22.11. Trong lúc chờ, bạn nhập file sản phẩm và đơn hàng xuất từ Seller Center, mọi gói đều dùng được.
      </p>
    </>
  );
};
