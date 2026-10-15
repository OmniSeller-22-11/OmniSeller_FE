import api from './axiosInstance';
import type { ApiResponse } from './authApi';

export interface CostProfileDto {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  shopId: string;
  shopName: string;
  platformFeePct: number;
  shippingCost: number;
  adCostPerOrder: number;
  netProfit: number;
  netMarginPct: number;
  breakevenPrice: number;
  updatedAt: string;
}

export interface CostProfileRequest {
  productId: string;
  shopId: string;
  platformFeePct: number;
  shippingCost: number;
  adCostPerOrder: number;
}

export const costProfileApi = {
  getByWorkspace: (workspaceId: string) =>
    api.get<ApiResponse<CostProfileDto[]>>(`/workspaces/${workspaceId}/cost-profiles`),

  getByProduct: (workspaceId: string, productId: string) =>
    api.get<ApiResponse<CostProfileDto[]>>(`/workspaces/${workspaceId}/cost-profiles/product/${productId}`),

  upsert: (workspaceId: string, data: CostProfileRequest) =>
    api.post<ApiResponse<CostProfileDto>>(`/workspaces/${workspaceId}/cost-profiles`, data),
};
