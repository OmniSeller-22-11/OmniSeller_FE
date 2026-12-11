import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { billingApi, type BillingCycle, type PaymentOrderResponse, type PlanQuote, type PlanResponse, type SubscriptionResponse } from '../api/billingApi';
import { workspaceApi } from '../api/workspaceApi';
import { useAuth } from '../hooks/useAuth';
import { useWorkspaceSignals } from '../contexts/WorkspaceSignalsContext';
import { Button, ConfirmDialog, Skeleton } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { SettingsShell } from '../components/settings/SettingsShell';
import { PlanGrid, PLAN_FEATURES } from '../components/settings/PlanGrid';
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

type PaymentNotice =
  | { state: 'checking'; orderCode: string }
  | { state: 'paid'; order: PaymentOrderResponse }
  | { state: 'pending'; orderCode: string }
  | { state: 'closed'; orderCode: string };

const POLL_ATTEMPTS = 8;
const POLL_INTERVAL_MS = 2000;

const formatDate = (value: string | null | undefined): string => (value ? new Date(value).toLocaleDateString('vi-VN') : '');

const errorMessage = (error: unknown, fallback: string): string => {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: string | null } } }).response;
    if (response?.data?.message) return response.data.message;
  }
  return fallback;
};

const statusLine = (subscription: SubscriptionResponse): { text: string; alert: boolean } => {
  if (subscription.priceMonthly <= 0) return { text: 'Gói miễn phí, không cần gia hạn', alert: false };
  if (subscription.status === 'trialing') return { text: `Dùng thử miễn phí đến ${formatDate(subscription.currentPeriodEnd)}`, alert: false };
  if (subscription.status === 'past_due') {
    return {
      text: `Hết hạn ngày ${formatDate(subscription.currentPeriodEnd)}. Tính năng giữ đến ${formatDate(subscription.graceUntil)}, sau đó về gói Free`,
      alert: true,
    };
  }
  if (subscription.status !== 'active') return { text: 'Gói đã hết hạn', alert: true };
  return { text: `${formatVnd(subscription.priceMonthly)}/tháng · dùng đến ${formatDate(subscription.currentPeriodEnd)}`, alert: false };
};

export const SettingsPlansScreen: React.FC = () => {
  const { workspace } = useAuth();
  const { toast } = useToast();
  const { shops, subscription, refreshSubscription } = useWorkspaceSignals();
  const [searchParams, setSearchParams] = useSearchParams();
  const [plans, setPlans] = useState<PlanResponse[]>([]);
  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState<PlanResponse | null>(null);
  const [quote, setQuote] = useState<PlanQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [payment, setPayment] = useState<PaymentNotice | null>(null);
  const [keeping, setKeeping] = useState(false);
  const [cycle, setCycle] = useState<BillingCycle>('monthly');

  useEffect(() => {
    if (!workspace) return;
    setLoading(true);
    Promise.allSettled([
      billingApi.getAllPlans().then((res) => setPlans([...(res.data.data ?? [])].sort((a, b) => a.priceMonthly - b.priceMonthly))),
      workspaceApi.getMembers(workspace.id).then((res) => setMemberCount((res.data.data ?? []).length)),
    ]).finally(() => setLoading(false));
  }, [workspace]);

  const current = useMemo(() => plans.find((plan) => plan.code === subscription?.planCode) ?? null, [plans, subscription?.planCode]);
  const freePlan = useMemo(() => plans.find((plan) => plan.priceMonthly <= 0) ?? null, [plans]);

  const openPlan = useCallback((plan: PlanResponse) => {
    setTarget(plan);
    setQuote(null);
    setQuoteError(null);
  }, []);

  useEffect(() => {
    if (subscription?.billingCycle === 'yearly') setCycle('yearly');
  }, [subscription?.billingCycle]);

  useEffect(() => {
    if (!workspace || !target) return;
    let active = true;
    billingApi
      .quote(workspace.id, target.id, cycle)
      .then((res) => active && setQuote(res.data.data))
      .catch((error: unknown) => active && setQuoteError(errorMessage(error, 'Chưa tính được số tiền. Thử lại sau ít phút.')));
    return () => {
      active = false;
    };
  }, [workspace, target, cycle]);

  const clearParams = useCallback(
    (...keys: string[]) => {
      const next = new URLSearchParams(searchParams);
      keys.forEach((key) => next.delete(key));
      if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  useEffect(() => {
    const code = searchParams.get('plan');
    if (!code || plans.length === 0 || !subscription || target) return;
    const plan = plans.find((item) => item.code === code);
    if (plan && plan.code !== subscription.planCode) openPlan(plan);
    else clearParams('plan');
  }, [searchParams, plans, subscription, target, openPlan, clearParams]);

  const closeDialog = () => {
    setTarget(null);
    clearParams('plan');
  };

  useEffect(() => {
    const orderCode = searchParams.get('orderCode');
    if (!workspace || !orderCode) return;
    const returnKeys = ['orderCode', 'code', 'id', 'cancel', 'status'];
    if (searchParams.get('cancel') === 'true' || searchParams.get('status') === 'CANCELLED') {
      setPayment({ state: 'closed', orderCode });
      clearParams(...returnKeys);
      return;
    }
    setPayment({ state: 'checking', orderCode });
    let cancelled = false;
    const poll = async () => {
      for (let attempt = 0; attempt < POLL_ATTEMPTS && !cancelled; attempt++) {
        try {
          const order = (await billingApi.getOrder(workspace.id, orderCode)).data.data;
          if (order.status === 'paid') {
            await refreshSubscription();
            if (!cancelled) setPayment({ state: 'paid', order });
            return;
          }
          if (order.status !== 'pending') {
            if (!cancelled) setPayment({ state: 'closed', orderCode });
            return;
          }
        } catch {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
      }
      if (!cancelled) setPayment({ state: 'pending', orderCode });
    };
    void poll().finally(() => {
      if (!cancelled) clearParams(...returnKeys);
    });
    return () => {
      cancelled = true;
    };
  }, [workspace, searchParams, clearParams, refreshSubscription]);

  const downgradeWarnings = (plan: PlanResponse): string[] => {
    const warnings: string[] = [];
    if (plan.maxShops >= 0 && shops.length > plan.maxShops) warnings.push(`Bạn đang có ${shops.length} gian hàng, gói ${plan.name} chỉ cho ${plan.maxShops}. Gian hàng cũ vẫn giữ, nhưng không thêm được gian hàng mới.`);
    if (plan.maxStaff >= 0 && memberCount !== null && memberCount - 1 > plan.maxStaff) warnings.push(`Bạn đang có ${memberCount - 1} nhân viên, gói ${plan.name} chỉ cho ${plan.maxStaff}.`);
    const lost = PLAN_FEATURES.filter((feature) => current?.featureFlags.includes(feature.flag) && !plan.featureFlags.includes(feature.flag)).map((feature) => feature.label.toLowerCase());
    if (lost.length > 0) warnings.push(`Sẽ tắt: ${lost.join(', ')}.`);
    return warnings;
  };

  const confirm = async () => {
    if (!workspace || !target) return;
    try {
      const result = (await billingApi.checkout(workspace.id, target.id, cycle)).data.data;
      if (result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }
      await refreshSubscription();
      toast(
        'success',
        result.quote.kind === 'schedule'
          ? `Gói hiện tại giữ đến ${formatDate(result.quote.effectiveDate)}, sau đó chuyển về ${target.name}.`
          : `Đã chuyển sang gói ${target.name}.`,
      );
      closeDialog();
    } catch (error) {
      toast('error', errorMessage(error, 'Chưa tạo được thanh toán. Thử lại sau ít phút hoặc liên hệ 22.11.'));
    }
  };

  const keepCurrent = async () => {
    if (!workspace) return;
    setKeeping(true);
    try {
      await billingApi.cancelPendingChange(workspace.id);
      await refreshSubscription();
      toast('success', `Đã giữ gói ${subscription?.planName ?? ''}.`);
    } catch (error) {
      toast('error', errorMessage(error, 'Chưa huỷ được lịch đổi gói. Thử lại sau ít phút.'));
    } finally {
      setKeeping(false);
    }
  };

  const actionLabel = (plan: PlanResponse, isCurrent: boolean, upgrade: boolean): string => {
    if (!subscription) return plan.name;
    if (isCurrent) {
      if (subscription.status === 'trialing') return `Thanh toán gói ${plan.name}`;
      if (subscription.status === 'active' && subscription.billingCycle !== cycle) return cycle === 'yearly' ? 'Chuyển sang trả theo năm' : 'Chuyển sang trả theo tháng';
      if (subscription.status === 'active') return cycle === 'yearly' ? 'Gia hạn thêm 1 năm' : 'Gia hạn thêm 1 tháng';
      return `Gia hạn gói ${plan.name}`;
    }
    if (subscription.status === 'trialing' || subscription.status === 'past_due' || subscription.priceMonthly <= 0) return `Thanh toán gói ${plan.name}`;
    return upgrade ? `Nâng lên ${plan.name}` : `Chuyển về ${plan.name}`;
  };

  const status = subscription ? statusLine(subscription) : null;
  const paidPlan = plans.find((plan) => plan.priceMonthly > 0);
  const yearlyMonthsSaved = paidPlan && paidPlan.priceYearly > 0 ? Math.round(12 - paidPlan.priceYearly / paidPlan.priceMonthly) : 0;
  const dialogTitle = !target ? '' : quote?.kind === 'pay' ? `Thanh toán gói ${target.name}` : quote?.kind === 'schedule' ? `Chuyển về gói ${target.name}?` : `Chuyển sang gói ${target.name}?`;
  const confirmLabel = quote?.kind === 'pay' ? `Thanh toán ${formatVnd(quote.amount)}` : quote?.kind === 'schedule' ? 'Hẹn chuyển gói' : 'Chuyển gói';

  return (
    <SettingsShell description="Gói đang dùng, hạn mức, thanh toán và lịch đổi gói.">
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
          {payment && <PaymentBanner notice={payment} onDismiss={() => setPayment(null)} />}

          <section className="relative overflow-hidden rounded-[26px] bg-brand-ink text-brand-paper p-5 sm:p-7">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(rgba(248,243,235,0.06)_1px,transparent_1px)] [background-size:22px_22px]" />
            <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 w-80 h-80 rounded-full bg-brand-accent/30 blur-[100px]" />
            <div className="relative flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-[14px] text-brand-paper/70">{subscription.status === 'trialing' ? 'Đang dùng thử' : 'Gói đang dùng'}</p>
                <h2 className="mt-1 font-display text-[clamp(30px,3.4vw,42px)] leading-none font-extrabold tracking-[-0.035em]">{subscription.planName}</h2>
                {status && <p className={`mt-2 text-[14px] ${status.alert ? 'font-semibold text-[#F2A49E]' : 'text-brand-paper/70'}`}>{status.text}</p>}
                {subscription.pendingPlanName && (
                  <p className="mt-2 text-[14px] text-brand-paper">
                    Từ {formatDate(subscription.currentPeriodEnd)} chuyển về gói <span className="font-semibold">{subscription.pendingPlanName}</span>.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {subscription.pendingPlanName && (
                  <Button variant="secondary" isLoading={keeping} onClick={() => void keepCurrent()}>
                    Giữ gói {subscription.planName}
                  </Button>
                )}
                {subscription.status === 'past_due' && current && (
                  <Button variant="accent" onClick={() => openPlan(current)}>
                    Gia hạn ngay
                  </Button>
                )}
                {subscription.status === 'active' && subscription.priceMonthly > 0 && !subscription.pendingPlanName && freePlan && (
                  <button type="button" onClick={() => openPlan(freePlan)} className="text-[13px] text-brand-paper/65 underline underline-offset-4 hover:text-brand-paper cursor-pointer">
                    Về gói Free khi hết kỳ
                  </button>
                )}
              </div>
            </div>
            <div className="relative mt-6 grid gap-3 md:grid-cols-3">
              <Meter label="Gian hàng" used={shops.length} limit={current?.maxShops ?? null} unit="gian hàng" />
              <Meter label="Tài khoản nhân viên" used={Math.max(0, (memberCount ?? 1) - 1)} limit={current?.maxStaff ?? null} unit="tài khoản" />
              <Meter
                label="Lượt AI tháng này"
                used={subscription.aiUsedCount}
                limit={subscription.aiQuotaMonthly}
                unit="lượt"
                hint={subscription.aiQuotaResetDate ? `Làm mới ngày ${formatDate(subscription.aiQuotaResetDate)}` : undefined}
              />
            </div>
          </section>

          <section aria-labelledby="plans-title">
            <h2 id="plans-title" className="font-display text-[20px] font-bold tracking-[-0.02em] text-brand-ink">So sánh các gói</h2>
            <p className="mt-1 text-[14px] text-brand-muted">Nâng gói có hiệu lực ngay sau khi thanh toán, phần chưa dùng của gói cũ được trừ vào số tiền. Hạ gói có hiệu lực khi hết kỳ.</p>
            {yearlyMonthsSaved > 0 && (
              <div role="radiogroup" aria-label="Chu kỳ thanh toán" className="mt-4 inline-flex rounded-full bg-white border border-brand-line p-1">
                {(['monthly', 'yearly'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={cycle === value}
                    onClick={() => setCycle(value)}
                    className={`h-9 px-4 rounded-full text-[13px] font-semibold cursor-pointer ${cycle === value ? 'bg-brand-ink text-brand-paper' : 'text-brand-ink hover:bg-brand-sand'}`}
                  >
                    {value === 'monthly' ? 'Trả theo tháng' : `Trả theo năm, tặng ${yearlyMonthsSaved} tháng`}
                  </button>
                ))}
              </div>
            )}
            <PlanGrid
              className="mt-4"
              cycle={cycle}
              plans={plans}
              currentCode={subscription.planCode}
              renderAction={(plan, isCurrent, upgrade) =>
                plan.code === subscription.pendingPlanCode ? (
                  <Button variant="secondary" className="w-full" disabled>
                    Đã hẹn từ {formatDate(subscription.currentPeriodEnd)}
                  </Button>
                ) : (
                  <Button variant={isCurrent && subscription.status === 'active' ? 'outline' : upgrade || isCurrent ? 'primary' : 'outline'} className="w-full" onClick={() => openPlan(plan)}>
                    {actionLabel(plan, isCurrent, upgrade)}
                  </Button>
                )
              }
            />
            <p className="mt-3 text-[13px] text-brand-muted">Thanh toán qua PayOS bằng mã QR ngân hàng. Gói kích hoạt ngay khi PayOS báo nhận tiền.</p>
          </section>
        </>
      )}

      <ConfirmDialog
        open={target !== null}
        onClose={closeDialog}
        title={dialogTitle}
        confirmLabel={confirmLabel}
        tone={quote?.kind === 'schedule' || quote?.kind === 'switch_now' ? 'danger' : 'default'}
        description={target && <QuoteDetails target={target} current={current} quote={quote} error={quoteError} warnings={quote && quote.kind !== 'pay' ? downgradeWarnings(target) : []} />}
        onConfirm={quote && quote.kind !== 'none' ? confirm : closeDialog}
      />
    </SettingsShell>
  );
};

const QuoteDetails: React.FC<{ target: PlanResponse; current: PlanResponse | null; quote: PlanQuote | null; error: string | null; warnings: string[] }> = ({
  target,
  current,
  quote,
  error,
  warnings,
}) => {
  if (error) return <p className="text-error">{error}</p>;
  if (!quote) return <Skeleton variant="rectangular" className="h-[96px] rounded-[14px]" />;
  if (quote.kind === 'none') return <p>Bạn đang dùng gói {target.name}.</p>;
  return (
    <div className="flex flex-col gap-3">
      {quote.kind === 'pay' && (
        <dl className="rounded-[14px] border border-brand-line bg-brand-paper px-4 py-3 text-[14px]">
          <div className="flex justify-between gap-4">
            <dt className="text-brand-muted">Gói {target.name}, 1 {quote.billingCycle === 'yearly' ? 'năm' : 'tháng'}</dt>
            <dd className="tabular-nums">{formatVnd(quote.price)}</dd>
          </div>
          {quote.credit > 0 && (
            <div className="mt-1.5 flex justify-between gap-4">
              <dt className="text-brand-muted">Trừ phần chưa dùng của gói {current?.name ?? 'cũ'}</dt>
              <dd className="tabular-nums">-{formatVnd(quote.credit)}</dd>
            </div>
          )}
          <div className="mt-2 pt-2 border-t border-brand-line flex justify-between gap-4 font-semibold text-brand-ink">
            <dt>Thanh toán</dt>
            <dd className="tabular-nums">{formatVnd(quote.amount)}</dd>
          </div>
        </dl>
      )}
      {quote.kind === 'pay' && (
        <p>
          Gói dùng đến <span className="font-semibold text-brand-ink">{formatDate(quote.periodEnd)}</span>
          {quote.bonusDays > 0 ? `, gồm ${quote.bonusDays} ngày đổi từ phần tiền dư` : ''}. Bạn sẽ chuyển sang trang PayOS để quét mã QR.
        </p>
      )}
      {quote.kind === 'schedule' && (
        <p>
          Gói hiện tại giữ nguyên đến <span className="font-semibold text-brand-ink">{formatDate(quote.effectiveDate)}</span>, sau đó chuyển về gói {target.name}
          {target.priceMonthly > 0 ? ' và cần thanh toán để dùng tiếp.' : '.'}
        </p>
      )}
      {quote.kind === 'switch_now' && <p>Workspace chuyển ngay về gói {target.name}.</p>}
      {warnings.map((warning) => (
        <p key={warning} className="flex gap-2 text-brand-ink">
          <span className="material-symbols-outlined text-[18px] text-warning">warning</span>
          {warning}
        </p>
      ))}
    </div>
  );
};

const PaymentBanner: React.FC<{ notice: PaymentNotice; onDismiss: () => void }> = ({ notice, onDismiss }) => {
  const content =
    notice.state === 'checking'
      ? { icon: 'progress_activity', text: `Đang xác nhận thanh toán đơn ${notice.orderCode} với PayOS...`, tone: 'border-brand-line bg-white' }
      : notice.state === 'paid'
        ? { icon: 'check_circle', text: `Đã nhận ${formatVnd(notice.order.amount)}. Gói ${notice.order.planName} đã kích hoạt.`, tone: 'border-success/30 bg-success-container' }
        : notice.state === 'pending'
          ? { icon: 'schedule', text: `PayOS chưa báo nhận tiền cho đơn ${notice.orderCode}. Gói sẽ tự kích hoạt khi tiền về, bạn có thể tải lại trang sau ít phút.`, tone: 'border-warning/30 bg-warning-container' }
          : { icon: 'info', text: `Thanh toán đơn ${notice.orderCode} đã huỷ hoặc hết hạn. Gói hiện tại giữ nguyên.`, tone: 'border-brand-line bg-white' };
  return (
    <div role="status" className={`flex items-start gap-3 rounded-[18px] border px-4 py-3 text-[14px] text-brand-ink ${content.tone}`}>
      <span className={`material-symbols-outlined text-[20px] ${notice.state === 'checking' ? 'animate-spin motion-reduce:animate-none' : ''}`}>{content.icon}</span>
      <p className="flex-1">{content.text}</p>
      {notice.state !== 'checking' && (
        <button type="button" onClick={onDismiss} aria-label="Đóng thông báo" className="text-brand-muted hover:text-brand-ink cursor-pointer">
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      )}
    </div>
  );
};
