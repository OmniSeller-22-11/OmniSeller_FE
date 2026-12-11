import React from 'react';
import type { SubscriptionResponse } from '../../api/billingApi';

const TRIAL_WARNING_DAYS = 3;
const DAY_MS = 86_400_000;

interface BillingNoticeProps {
  subscription: SubscriptionResponse | null;
  onOpenPlans: () => void;
}

function daysUntil(value: string): number {
  const end = new Date(`${value}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((end.getTime() - today.getTime()) / DAY_MS);
}

export const BillingNotice: React.FC<BillingNoticeProps> = ({ subscription, onOpenPlans }) => {
  if (!subscription) return null;
  let text: string | null = null;
  let action = 'Xem gói';
  if (subscription.status === 'past_due') {
    const grace = subscription.graceUntil ? new Date(subscription.graceUntil).toLocaleDateString('vi-VN') : null;
    text = `Gói ${subscription.planName} đã hết hạn.${grace ? ` Tính năng giữ đến ${grace}, sau đó workspace về gói Free.` : ''}`;
    action = 'Gia hạn';
  } else if (subscription.status === 'trialing') {
    const left = daysUntil(subscription.currentPeriodEnd);
    if (left <= TRIAL_WARNING_DAYS) {
      text = left <= 0 ? `Hôm nay là ngày dùng thử cuối của gói ${subscription.planName}.` : `Còn ${left} ngày dùng thử gói ${subscription.planName}.`;
      action = 'Thanh toán';
    }
  }
  if (!text) return null;
  return (
    <div role="status" className="border-b border-warning/25 bg-warning-container">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8 text-[14px] text-brand-ink">
        <span className="material-symbols-outlined text-[20px] text-warning">schedule</span>
        <p className="flex-1 min-w-[200px]">{text}</p>
        <button type="button" onClick={onOpenPlans} className="h-8 px-3.5 rounded-full bg-brand-ink text-brand-paper text-[13px] font-semibold cursor-pointer hover:bg-[#2E2924]">
          {action}
        </button>
      </div>
    </div>
  );
};
