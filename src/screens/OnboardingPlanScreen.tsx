import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { billingApi, type PlanResponse, type SubscriptionResponse } from '../api/billingApi';
import { useAuth } from '../hooks/useAuth';
import { Button, Skeleton } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { OnboardingShell } from '../components/onboarding/OnboardingShell';
import { PlanGrid } from '../components/settings/PlanGrid';

export const OnboardingPlanScreen: React.FC = () => {
  const navigate = useNavigate();
  const { workspace, advanceOnboarding } = useAuth();
  const { toast } = useToast();
  const [plans, setPlans] = useState<PlanResponse[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [choosing, setChoosing] = useState<string | null>(null);

  useEffect(() => {
    Promise.allSettled([
      billingApi.getAllPlans().then((res) => setPlans(res.data.data ?? [])),
      workspace ? billingApi.getSubscription(workspace.id).then((res) => setSubscription(res.data.data ?? null)) : Promise.resolve(),
    ]).finally(() => setLoading(false));
  }, [workspace]);

  const trialEnd = subscription?.status === 'trialing' ? new Date(subscription.currentPeriodEnd).toLocaleDateString('vi-VN') : null;

  const choose = async (plan: PlanResponse) => {
    if (!workspace) return;
    if (plan.code === subscription?.planCode) {
      await advanceOnboarding('connect');
      navigate('/onboarding/connect');
      return;
    }
    setChoosing(plan.code);
    try {
      await billingApi.changeTrialPlan(workspace.id, plan.id);
      await advanceOnboarding('connect');
      navigate('/onboarding/connect');
    } catch {
      toast('error', `Chưa chọn được gói ${plan.name}. Đổi gói sau trong Cài đặt > Gói dịch vụ.`);
    } finally {
      setChoosing(null);
    }
  };

  return (
    <OnboardingShell step={2} title="Chọn gói hợp với shop của bạn" description={trialEnd ? `Bạn đang dùng thử miễn phí đến ${trialEnd}, chưa cần thanh toán. Hết hạn dùng thử, bạn thanh toán để giữ gói hoặc về gói Free.` : "Đổi gói bất cứ lúc nào trong Cài đặt. Gói nào cũng dùng được cho Shopee, TikTok Shop và website."}>
      {loading ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} variant="rectangular" className="h-[520px] rounded-[24px]" />
          ))}
        </div>
      ) : (
        <PlanGrid
          plans={plans}
          highlightCode="premium"
          currentCode={null}
          renderAction={(plan) => (
            <Button
              variant={plan.code === 'premium' ? 'primary' : 'outline'}
              size="lg"
              className="w-full"
              isLoading={choosing === plan.code}
              disabled={choosing !== null && choosing !== plan.code}
              onClick={() => choose(plan)}
            >
              {plan.code === subscription?.planCode ? `Tiếp tục với ${plan.name}` : trialEnd ? `Dùng thử ${plan.name}` : `Chọn ${plan.name}`}
            </Button>
          )}
        />
      )}
    </OnboardingShell>
  );
};
