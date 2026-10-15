import api from './axiosInstance';
import type { ApiResponse } from './authApi';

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
  roasActual: number;
  roasBreakeven: number;
  healthStatus: string | null;
  createdAt: string;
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

export const adsApi = {
  getByWorkspace: (workspaceId: string) =>
    api.get<ApiResponse<AdCampaignDto[]>>(`/workspaces/${workspaceId}/ad-campaigns`),

  getById: (workspaceId: string, campaignId: string) =>
    api.get<ApiResponse<AdCampaignDto>>(`/workspaces/${workspaceId}/ad-campaigns/${campaignId}`),

  create: (workspaceId: string, data: AdCampaignRequest) =>
    api.post<ApiResponse<AdCampaignDto>>(`/workspaces/${workspaceId}/ad-campaigns`, data),
};
