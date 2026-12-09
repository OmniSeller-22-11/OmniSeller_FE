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
  const { workspace } = useAuth();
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

  const choose = async (plan: PlanResponse) => {
    if (!workspace) return;
    if (plan.code === subscription?.planCode) {
      navigate('/onboarding/connect');
      return;
    }
    setChoosing(plan.code);
    try {
      await billingApi.changePlan(workspace.id, plan.id);
      navigate('/onboarding/connect');
    } catch {
      toast('error', `Chưa chọn được gói ${plan.name}. Thử lại hoặc chọn sau trong Cài đặt.`);
    } finally {
      setChoosing(null);
    }
  };

  return (
    <OnboardingShell step={2} title="Chọn gói hợp với shop của bạn" description="Đổi gói bất cứ lúc nào trong Cài đặt. Gói nào cũng dùng được cho Shopee, TikTok Shop và website.">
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
              {plan.code === subscription?.planCode ? `Giữ gói ${plan.name}` : `Chọn ${plan.name}`}
            </Button>
          )}
        />
      )}
    </OnboardingShell>
  );
};
