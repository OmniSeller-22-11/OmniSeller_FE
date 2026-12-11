import api from './axiosInstance';
import type { ApiResponse } from './authApi';

export interface PlanResponse {
  id: number;
  code: string;
  name: string;
  priceMonthly: number;
  maxShops: number;
  maxStaff: number;
  aiQuotaMonthly: number;
  syncIntervalMin: number;
  featureFlags: string[];
  priceYearly: number;
}

export type BillingCycle = 'monthly' | 'yearly';

export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'expired' | 'cancelled';

export interface SubscriptionResponse {
  id: string;
  planCode: string;
  planName: string;
  priceMonthly: number;
  billingCycle: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  status: SubscriptionStatus;
  aiUsedCount: number;
  aiQuotaMonthly: number;
  aiQuotaResetDate: string;
  pendingPlanCode: string | null;
  pendingPlanName: string | null;
  pendingBillingCycle: string | null;
  graceUntil: string | null;
}

export type QuoteKind = 'pay' | 'schedule' | 'switch_now' | 'none';

export interface PlanQuote {
  kind: QuoteKind;
  planId: number;
  planCode: string;
  planName: string;
  billingCycle: string;
  price: number;
  credit: number;
  amount: number;
  bonusDays: number;
  effectiveDate: string;
  periodEnd: string | null;
}

export interface CheckoutResponse {
  quote: PlanQuote;
  orderCode: number | null;
  checkoutUrl: string | null;
  subscription: SubscriptionResponse;
}

export type PaymentStatus = 'pending' | 'paid' | 'cancelled' | 'expired' | 'failed';

export interface PaymentOrderResponse {
  orderCode: number;
  status: PaymentStatus;
  planCode: string;
  planName: string;
  billingCycle: string;
  amount: number;
  credit: number;
  createdAt: string;
  paidAt: string | null;
}

export interface AiUsageResponse {
  used: number;
  quota: number;
  resetDate: string | null;
}

export const billingApi = {
  getAllPlans: () =>
    api.get<ApiResponse<PlanResponse[]>>('/plans'),

  getSubscription: (workspaceId: string) =>
    api.get<ApiResponse<SubscriptionResponse>>(`/workspaces/${workspaceId}/subscription`),

  getAiUsage: (workspaceId: string) =>
    api.get<ApiResponse<AiUsageResponse>>(`/workspaces/${workspaceId}/usage/ai`),

  changeTrialPlan: (workspaceId: string, planId: number) =>
    api.put<ApiResponse<SubscriptionResponse>>(`/workspaces/${workspaceId}/subscription/change-plan`, { planId }),

  quote: (workspaceId: string, planId: number, billingCycle: BillingCycle = 'monthly') =>
    api.get<ApiResponse<PlanQuote>>(`/workspaces/${workspaceId}/billing/quote`, { params: { planId, billingCycle } }),

  checkout: (workspaceId: string, planId: number, billingCycle: BillingCycle = 'monthly') =>
    api.post<ApiResponse<CheckoutResponse>>(`/workspaces/${workspaceId}/billing/checkout`, { planId, billingCycle }),

  cancelPendingChange: (workspaceId: string) =>
    api.delete<ApiResponse<SubscriptionResponse>>(`/workspaces/${workspaceId}/billing/pending-change`),

  getOrder: (workspaceId: string, orderCode: string | number) =>
    api.get<ApiResponse<PaymentOrderResponse>>(`/workspaces/${workspaceId}/billing/orders/${orderCode}`),
};
