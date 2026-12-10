import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { setFeatureLockHandler, type FeatureLockDetail } from '../api/axiosInstance';
import { FeatureLockDialog } from '../components/billing/FeatureLockDialog';
import { usePlans } from '../hooks/usePlans';

const ROUTE_FEATURES: Array<[string, string]> = [
  ['/report', 'report'],
  ['/pricing', 'pricing'],
  ['/ads', 'ads'],
  ['/promotions', 'promotion'],
  ['/content-check', 'content_check'],
  ['/products', 'product'],
  ['/stores', 'workspace'],
  ['/settings/staff', 'workspace'],
  ['/settings/activity', 'workspace'],
  ['/ai-tasks', 'ai'],
];

function shouldShow(detail: FeatureLockDetail, pathname: string): boolean {
  if (detail.method !== 'get' || detail.feature.endsWith('_limit')) return true;
  const route = ROUTE_FEATURES.find(([prefix]) => pathname.startsWith(prefix));
  return route?.[1] === detail.feature;
}

export const FeatureLockProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const pathRef = useRef(pathname);
  const [lock, setLock] = useState<FeatureLockDetail | null>(null);
  const plans = usePlans(lock !== null);

  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    setFeatureLockHandler((detail) => {
      if (shouldShow(detail, pathRef.current)) setLock((current) => current ?? detail);
    });
    return () => setFeatureLockHandler(() => {});
  }, []);

  const plan = useMemo(() => (lock?.requiredPlan ? plans.find((item) => item.code === lock.requiredPlan && item.priceMonthly > 0) ?? null : null), [lock, plans]);
  const close = useCallback(() => setLock(null), []);
  const viewPlan = useCallback(
    (planCode: string | null) => {
      setLock(null);
      navigate(planCode ? `/settings/plans?plan=${encodeURIComponent(planCode)}` : '/settings/plans');
    },
    [navigate],
  );

  return (
    <>
      {children}
      <FeatureLockDialog lock={lock} plan={plan} onClose={close} onViewPlan={viewPlan} />
    </>
  );
};
