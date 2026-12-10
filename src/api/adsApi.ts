import api from './axiosInstance';
import type { ApiResponse } from './authApi';

export type CampaignHealth = 'good' | 'below_target' | 'below_breakeven' | 'no_data';

export interface AdWindowStatsDto {
  windowDays: number;
  daysWithData: number;
  spend: number;
  gmv: number;
  orders: number;
  roas: number | null;
}

export interface AdCampaignDto {
  id: string;
  productId: string;
  productName: string;
  shopId: string;
  shopName: string;
  name: string;
  channelAdType: string;
  objective: string;
  dailyBudget: number;
  startDate: string;
  endDate: string;
  totalRevenue: number;
  roasActual: number | null;
  roasBreakeven: number | null;
  healthStatus: CampaignHealth | null;
  createdAt: string;
  targetRoas: number | null;
  shortWindow: AdWindowStatsDto;
  longWindow: AdWindowStatsDto;
  lastStatDate: string | null;
}

export interface AdCampaignRequest {
  productId: string;
  shopId: string;
  name: string;
  channelAdType: string;
  objective: string;
  dailyBudget: number;
  startDate: string;
  endDate: string;
}

export interface AdCampaignStatsDto {
  campaignId: string;
  name: string;
  productId: string;
  shopId: string;
  channelAdType: string;
  dailyBudget: number;
  budgetScaleDown: number;
  budgetScaleUp: number;
  asOf: string | null;
  lastDataDaysAgo: number | null;
  stale: boolean;
  shortWindow: AdWindowStatsDto;
  longWindow: AdWindowStatsDto;
}

export interface AdDailyPointDto {
  date: string;
  spend: number;
  gmv: number;
  orders: number;
  roas: number | null;
}

export interface AdEconomicsDto {
  price: number;
  contributionMargin: number;
  contributionMarginPct: number;
  breakevenRoas: number | null;
  targetRoas: number | null;
  targetMarginPct: number;
  dailyBudget: number;
  roas: number | null;
  expectedDailyGmv: number | null;
  expectedDailyOrders: number | null;
  expectedDailyProfit: number | null;
  expectedPeriodProfit: number | null;
  projectionDays: number;
  profitable: boolean | null;
  missingFeeTypes: string[];
}

export interface AdCampaignPerformanceDto {
  stats: AdCampaignStatsDto;
  daily: AdDailyPointDto[];
  economics: AdEconomicsDto | null;
  healthStatus: CampaignHealth;
  economicsNote: string | null;
}

export interface AdSimulationRequest {
  productId: string;
  shopId: string;
  dailyBudget: number;
  roas?: number;
  targetMarginPct?: number;
}

export const adsApi = {
  getByWorkspace: (workspaceId: string) =>
    api.get<ApiResponse<AdCampaignDto[]>>(`/workspaces/${workspaceId}/ad-campaigns`),

  getById: (workspaceId: string, campaignId: string) =>
    api.get<ApiResponse<AdCampaignDto>>(`/workspaces/${workspaceId}/ad-campaigns/${campaignId}`),

  getPerformance: (workspaceId: string, campaignId: string) =>
    api.get<ApiResponse<AdCampaignPerformanceDto>>(`/workspaces/${workspaceId}/ad-campaigns/${campaignId}/performance`),

  simulate: (workspaceId: string, data: AdSimulationRequest, signal?: AbortSignal) =>
    api.post<ApiResponse<AdEconomicsDto>>(`/workspaces/${workspaceId}/ad-campaigns/simulate`, data, { signal }),

  create: (workspaceId: string, data: AdCampaignRequest) =>
    api.post<ApiResponse<AdCampaignDto>>(`/workspaces/${workspaceId}/ad-campaigns`, data),
};
