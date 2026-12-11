import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Check } from 'lucide-react';
import type { PlanResponse } from '../../api/billingApi';
import { formatCount, formatVnd } from '../../utils/format';
import { slotString, useSlot } from '../../hooks/useSlot';
import { EText } from '../site/Editable';

const FEATURE_LABEL: Record<string, string> = {
  product: 'Sản phẩm và gian hàng',
  content_check: 'Kiểm tra nội dung',
  pricing: 'Định giá theo lãi',
  report: 'Báo cáo',
  ads: 'Quảng cáo',
  promotion: 'Khuyến mãi',
};

const PLAN_FIT = {
  standard: 'Cho shop mới lên sàn, một người vận hành.',
  premium: 'Cho shop đang tăng đơn, cần biết lãi từng sản phẩm.',
  highclass: 'Cho thương hiệu nhiều gian hàng và đội ngũ riêng.',
};

const RECOMMENDED_PLAN = 'premium';

function limitLabel(value: number, unit: string): string {
  return value < 0 ? `Không giới hạn ${unit}` : `${formatCount(value)} ${unit}`;
}

function planLines(plan: PlanResponse): string[] {
  return [
    limitLabel(plan.maxShops, 'gian hàng'),
    limitLabel(plan.maxStaff, 'nhân viên'),
    `${limitLabel(plan.aiQuotaMonthly, 'lượt AI')} mỗi tháng`,
    `Đồng bộ API mỗi ${plan.syncIntervalMin} phút khi sàn cấp quyền`,
    ...plan.featureFlags.map((flag) => FEATURE_LABEL[flag] ?? flag),
  ];
}

interface PricingSectionProps {
  plans: PlanResponse[];
  isLoading: boolean;
  hasError: boolean;
  onRetry: () => void;
}

export const PricingSection: React.FC<PricingSectionProps> = ({ plans, isLoading, hasError, onRetry }) => {
  const reduceMotion = useReducedMotion();
  const fit = useSlot(
    'pricing.fit',
    {
      label: 'Mô tả ngắn cho từng gói',
      kind: 'fields',
      help: 'Giá và quyền lợi của gói lấy từ hệ thống thanh toán, không sửa ở đây.',
      fields: [
        { key: 'standard', label: 'Gói Standard', type: 'textarea' },
        { key: 'premium', label: 'Gói Premium', type: 'textarea' },
        { key: 'highclass', label: 'Gói Highclass', type: 'textarea' },
      ],
    },
    { data: PLAN_FIT }
  );

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5" aria-busy="true" aria-label="Đang tải bảng giá">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-[460px] rounded-[28px] border border-brand-line bg-white/70 animate-pulse" />
        ))}
      </div>
    );
  }

  if (hasError || plans.length === 0) {
    return (
      <div className="rounded-[28px] border border-brand-line bg-white px-6 py-12 text-center">
        <p className="text-[16px] text-brand-ink">Chưa tải được bảng giá. Kiểm tra kết nối rồi thử lại, hoặc tạo tài khoản để xem các gói.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="h-11 px-5 rounded-full border border-brand-ink text-brand-ink font-semibold text-[14px] hover:bg-brand-ink hover:text-brand-paper transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
          >
            Tải lại bảng giá
          </button>
          <Link to="/register" className="h-11 px-5 inline-flex items-center rounded-full bg-brand-accent text-white font-semibold text-[14px] hover:bg-brand-accent-hover transition-colors">
            Tạo tài khoản
          </Link>
        </div>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch" {...fit.bind}>
      {plans.map((plan, index) => {
        const isRecommended = plan.code === RECOMMENDED_PLAN;
        return (
          <motion.li
            key={plan.id}
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '0px 0px -10% 0px' }}
            transition={{ duration: 0.5, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
            className={`relative flex flex-col rounded-[28px] p-7 sm:p-8 ${
              isRecommended
                ? 'bg-brand-ink text-brand-paper md:-my-4 md:py-12 shadow-[0_40px_80px_-40px_rgba(20,20,20,0.7)]'
                : 'bg-white text-brand-ink border border-brand-line'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display font-extrabold text-[26px] tracking-[-0.02em]">{plan.name}</h3>
              {isRecommended && (
                <EText as="span" slot="pricing.badge" label="Nhãn gói đề xuất" text="Đề xuất" className="rounded-full bg-brand-accent px-3 py-1 text-[12px] font-semibold text-white" styles={['backgroundColor', 'color']} />
              )}
            </div>
            <p className={`mt-2 text-[14px] leading-[1.5] ${isRecommended ? 'text-brand-muted-on-ink' : 'text-brand-muted'}`}>
              {slotString(fit.data, plan.code)}
            </p>
            <p className="mt-6 flex items-baseline gap-1.5">
              <span className="font-display font-extrabold text-[40px] leading-none tabular-nums tracking-[-0.03em]">{formatVnd(plan.priceMonthly)}</span>
              <span className={`text-[14px] ${isRecommended ? 'text-brand-muted-on-ink' : 'text-brand-muted'}`}>/tháng</span>
            </p>
            <ul className={`mt-7 pt-6 border-t flex flex-col gap-3 flex-1 ${isRecommended ? 'border-white/15' : 'border-brand-line'}`}>
              {planLines(plan).map((line) => (
                <li key={line} className="flex items-start gap-2.5 text-[14px] leading-[1.5]">
                  <Check className={`w-4 h-4 mt-0.5 shrink-0 ${isRecommended ? 'text-brand-kraft' : 'text-brand-accent'}`} aria-hidden="true" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/register"
              className={`mt-8 h-12 inline-flex items-center justify-center rounded-full font-semibold text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isRecommended
                  ? 'bg-brand-accent text-white hover:bg-brand-accent-hover focus-visible:outline-brand-paper'
                  : 'border border-brand-ink text-brand-ink hover:bg-brand-ink hover:text-brand-paper focus-visible:outline-brand-ink'
              }`}
            >
              Bắt đầu với {plan.name}
            </Link>
          </motion.li>
        );
      })}
    </ul>
  );
};
