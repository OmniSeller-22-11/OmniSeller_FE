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
}

export interface SubscriptionResponse {
  id: string;
  planCode: string;
  planName: string;
  priceMonthly: number;
  billingCycle: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  status: string;
  aiUsedCount: number;
  aiQuotaMonthly: number;
  aiQuotaResetDate: string;
}

export const billingApi = {
  getAllPlans: () =>
    api.get<ApiResponse<PlanResponse[]>>('/plans'),

  getSubscription: (workspaceId: string) =>
    api.get<ApiResponse<SubscriptionResponse>>(`/workspaces/${workspaceId}/subscription`),

  changePlan: (workspaceId: string, planId: number) =>
    api.put<ApiResponse<SubscriptionResponse>>(`/workspaces/${workspaceId}/subscription/change-plan`, { planId }),
};
