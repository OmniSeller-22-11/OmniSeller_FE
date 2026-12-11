import { useEffect, useState } from 'react';
import { billingApi, type PlanResponse } from '../api/billingApi';

export function usePlans(enabled = true): PlanResponse[] {
  const [plans, setPlans] = useState<PlanResponse[]>([]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    billingApi
      .getAllPlans()
      .then((res) => active && setPlans(res.data.data ?? []))
      .catch(() => active && setPlans([]));
    return () => {
      active = false;
    };
  }, [enabled]);

  return plans;
}
