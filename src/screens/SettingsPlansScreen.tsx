import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { billingApi, type PlanResponse } from '../api/billingApi';
import { workspaceApi } from '../api/workspaceApi';
import { useAuth } from '../hooks/useAuth';
import { useWorkspaceSignals } from '../contexts/WorkspaceSignalsContext';
import { Button, ConfirmDialog, Skeleton } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { SettingsShell } from '../components/settings/SettingsShell';
import { PlanGrid, PLAN_FEATURES, PLAN_ORDER } from '../components/settings/PlanGrid';
import { formatCount, formatVnd } from '../utils/format';

const Meter: React.FC<{ label: string; used: number; limit: number | null; unit: string; hint?: string }> = ({ label, used, limit, unit, hint }) => {
  const reduceMotion = useReducedMotion();
  const unlimited = limit === null || limit < 0;
  const ratio = unlimited || !limit ? 0 : Math.min(1, used / limit);
  const tight = ratio >= 0.8;
  return (
    <div className="rounded-[18px] bg-white/[0.06] border border-white/10 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] text-brand-paper/70">{label}</span>
        <span className={`text-[15px] font-semibold tabular-nums ${tight ? 'text-[#F2A49E]' : ''}`}>
          {formatCount(used)}
          <span className="text-brand-paper/55">/{unlimited ? '∞' : formatCount(limit ?? 0)}</span>
        </span>
      </div>
      <div className="mt-2.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${tight ? 'bg-brand-red' : 'bg-brand-kraft'}`}
          initial={reduceMotion ? false : { width: 0 }}
          animate={{ width: unlimited ? '100%' : `${Math.max(ratio * 100, 2)}%` }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          style={unlimited ? { opacity: 0.35 } : undefined}
        />
      </div>
      <p className="mt-2 text-[12px] text-brand-paper/55">{hint ?? (unlimited ? `Không giới hạn ${unit}` : `Còn ${formatCount(Math.max(0, (limit ?? 0) - used))} ${unit}`)}</p>
    </div>
  );
};

export const SettingsPlansScreen: React.FC = () => {
  const { workspace } = useAuth();
  const { toast } = useToast();
  const { shops, subscription, refreshSubscription } = useWorkspaceSignals();
  const [plans, setPlans] = useState<PlanResponse[]>([]);
  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState<PlanResponse | null>(null);

  useEffect(() => {
    if (!workspace) return;
    setLoading(true);
    Promise.allSettled([
      billingApi.getAllPlans().then((res) => setPlans([...(res.data.data ?? [])].sort((a, b) => PLAN_ORDER.indexOf(a.code) - PLAN_ORDER.indexOf(b.code)))),
      workspaceApi.getMembers(workspace.id).then((res) => setMemberCount((res.data.data ?? []).length)),
    ]).finally(() => setLoading(false));
  }, [workspace]);

  const current = useMemo(() => plans.find((plan) => plan.code === subscription?.planCode) ?? null, [plans, subscription?.planCode]);
  const currentIndex = current ? PLAN_ORDER.indexOf(current.code) : -1;
  const renewal = subscription?.currentPeriodEnd ? new Date(subscription.currentPeriodEnd).toLocaleDateString('vi-VN') : null;

  const downgradeWarnings = (plan: PlanResponse): string[] => {
    const warnings: string[] = [];
    if (plan.maxShops > 0 && shops.length > plan.maxShops) warnings.push(`Bạn đang có ${shops.length} gian hàng, gói ${plan.name} chỉ cho ${plan.maxShops}.`);
    if (plan.maxStaff > 0 && memberCount !== null && memberCount > plan.maxStaff) warnings.push(`Bạn đang có ${memberCount} tài khoản, gói ${plan.name} chỉ cho ${plan.maxStaff}.`);
    const lost = PLAN_FEATURES.filter((feature) => current?.featureFlags.includes(feature.flag) && !plan.featureFlags.includes(feature.flag)).map((feature) => feature.label.toLowerCase());
    if (lost.length > 0) warnings.push(`Sẽ tắt: ${lost.join(', ')}.`);
    return warnings;
  };

  const changePlan = async () => {
    if (!workspace || !target) return;
    try {
      await billingApi.changePlan(workspace.id, target.id);
      await refreshSubscription();
      toast('success', `Đã chuyển sang gói ${target.name}.`);
      setTarget(null);
    } catch {
      toast('error', 'Chưa đổi được gói. Thử lại sau ít phút hoặc liên hệ 22.11.');
    }
  };

  const isDowngrade = target ? PLAN_ORDER.indexOf(target.code) < currentIndex : false;

  return (
    <SettingsShell description="Gói đang dùng, hạn mức và các lựa chọn nâng hoặc hạ gói.">
      {loading || !subscription ? (
        <div className="flex flex-col gap-5">
          <Skeleton variant="rectangular" className="h-[230px] rounded-[26px]" />
          <div className="grid gap-4 lg:grid-cols-3">
            {[0, 1, 2].map((key) => (
              <Skeleton key={key} variant="rectangular" className="h-[420px] rounded-[22px]" />
            ))}
          </div>
        </div>
      ) : (
        <>
          <section className="relative overflow-hidden rounded-[26px] bg-brand-ink text-brand-paper p-5 sm:p-7">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(248,243,235,0.06)_1px,transparent_1px)] [background-size:22px_22px]" />
            <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 w-80 h-80 rounded-full bg-brand-accent/30 blur-[100px]" />
            <div className="relative flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-[14px] text-brand-paper/70">Gói đang dùng</p>
                <h2 className="mt-1 font-display text-[clamp(30px,3.4vw,42px)] leading-none font-extrabold tracking-[-0.035em]">{subscription.planName}</h2>
                <p className="mt-2 text-[14px] text-brand-paper/70">
                  {formatVnd(subscription.priceMonthly)}/tháng{renewal ? ` · gia hạn ngày ${renewal}` : ''}
                  {subscription.status !== 'active' && <span className="ml-2 font-semibold text-[#F2A49E]">Gói đã hết hạn</span>}
                </p>
              </div>
            </div>
            <div className="relative mt-6 grid gap-3 md:grid-cols-3">
              <Meter label="Gian hàng" used={shops.length} limit={current?.maxShops ?? null} unit="gian hàng" />
              <Meter label="Tài khoản nhân viên" used={memberCount ?? 0} limit={current?.maxStaff ?? null} unit="tài khoản" />
              <Meter
                label="Lượt AI tháng này"
                used={subscription.aiUsedCount}
                limit={subscription.aiQuotaMonthly}
                unit="lượt"
                hint={subscription.aiQuotaResetDate ? `Làm mới ngày ${new Date(subscription.aiQuotaResetDate).toLocaleDateString('vi-VN')}` : undefined}
              />
            </div>
          </section>

          <section aria-labelledby="plans-title">
            <h2 id="plans-title" className="font-display text-[20px] font-bold tracking-[-0.02em] text-brand-ink">So sánh các gói</h2>
            <p className="mt-1 text-[14px] text-brand-muted">Đổi gói có hiệu lực ngay. Phần chênh lệch được tính theo số ngày còn lại của kỳ.</p>
            <PlanGrid
              className="mt-4"
              plans={plans}
              currentCode={subscription.planCode}
              renderAction={(plan, isCurrent, upgrade) =>
                isCurrent ? (
                  <Button variant="secondary" className="w-full" disabled>
                    Gói hiện tại
                  </Button>
                ) : (
                  <Button variant={upgrade ? 'primary' : 'outline'} className="w-full" onClick={() => setTarget(plan)}>
                    {upgrade ? `Nâng lên ${plan.name}` : `Chuyển về ${plan.name}`}
                  </Button>
                )
              }
            />
          </section>
        </>
      )}

      <ConfirmDialog
        open={target !== null}
        onClose={() => setTarget(null)}
        title={target ? (isDowngrade ? `Chuyển về gói ${target.name}?` : `Nâng lên gói ${target.name}?`) : ''}
        confirmLabel={isDowngrade ? 'Chuyển gói' : 'Nâng gói'}
        tone={isDowngrade ? 'danger' : 'default'}
        description={
          target && (
            <div className="flex flex-col gap-2">
              <p>
                Giá mới <span className="font-semibold text-brand-ink">{formatVnd(target.priceMonthly)}/tháng</span>, áp dụng ngay sau khi xác nhận.
              </p>
              {isDowngrade &&
                downgradeWarnings(target).map((warning) => (
                  <p key={warning} className="flex gap-2 text-brand-ink">
                    <span className="material-symbols-outlined text-[18px] text-warning">warning</span>
                    {warning}
                  </p>
                ))}
            </div>
          )
        }
        onConfirm={changePlan}
      />
    </SettingsShell>
  );
};
