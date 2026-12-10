import React from 'react';
import type { FeatureLockDetail } from '../../api/axiosInstance';
import type { PlanResponse } from '../../api/billingApi';
import { Button, Modal } from '../ui';
import { formatVnd } from '../../utils/format';
import { featureLabel } from './featureLabels';

interface FeatureLockDialogProps {
  lock: FeatureLockDetail | null;
  plan: PlanResponse | null;
  onClose: () => void;
  onViewPlan: (planCode: string | null) => void;
}

function limitLine(lock: FeatureLockDetail, plan: PlanResponse): string | null {
  if (lock.feature === 'shop_limit') {
    return plan.maxShops < 0 ? 'Không giới hạn gian hàng' : `Tối đa ${plan.maxShops} gian hàng`;
  }
  if (lock.feature === 'staff_limit') {
    return plan.maxStaff < 0 ? 'Không giới hạn nhân viên' : `Tối đa ${plan.maxStaff} tài khoản nhân viên`;
  }
  return null;
}

export const FeatureLockDialog: React.FC<FeatureLockDialogProps> = ({ lock, plan, onClose, onViewPlan }) => {
  const label = lock ? featureLabel(lock.feature) : '';
  const extra = lock && plan ? limitLine(lock, plan) : null;
  return (
    <Modal
      open={lock !== null}
      onClose={onClose}
      title={plan ? `${label} có trong gói ${plan.name}` : `${label} chưa có trong gói hiện tại`}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Để sau
          </Button>
          <Button onClick={() => onViewPlan(plan?.code ?? lock?.requiredPlan ?? null)}>
            {plan ? `Xem gói ${plan.name}` : 'Xem các gói'}
          </Button>
        </>
      }
    >
      {lock && (
        <div className="flex flex-col gap-3 text-[14px] leading-relaxed text-brand-ink">
          <p>{lock.message}</p>
          {plan && (
            <div className="rounded-[16px] border border-brand-line bg-brand-paper px-4 py-3">
              <p className="flex items-baseline gap-1">
                <span className="font-display text-[22px] font-extrabold tracking-[-0.03em] tabular-nums">{formatVnd(plan.priceMonthly)}</span>
                <span className="text-brand-muted">/tháng</span>
              </p>
              {extra && <p className="mt-1 text-brand-muted">{extra}</p>}
            </div>
          )}
          <p className="text-[13px] text-brand-muted">Dữ liệu của bạn vẫn giữ nguyên. Chỉ chủ workspace thanh toán được gói.</p>
        </div>
      )}
    </Modal>
  );
};
