import api from './axiosInstance';
import type { ApiResponse } from './authApi';

export interface PromotionDto {
  id: string;
  promoType: string;
  discountMode: string;
  discountValue: number;
  maxDiscount: number | null;
  minOrderValue: number | null;
  startsAt: string;
  endsAt: string;
  appliedShopIds: string[];
  status: string;
  createdAt: string;
}

export interface PromotionRequest {
  promoType: string;
  discountMode: string;
  discountValue: number;
  maxDiscount?: number;
  minOrderValue?: number;
  startsAt: string;
  endsAt: string;
  appliedShopIds?: string[];
}

export const promotionApi = {
  getByWorkspace: (workspaceId: string) =>
    api.get<ApiResponse<PromotionDto[]>>(`/workspaces/${workspaceId}/promotions`),

  getById: (workspaceId: string, promotionId: string) =>
    api.get<ApiResponse<PromotionDto>>(`/workspaces/${workspaceId}/promotions/${promotionId}`),

  create: (workspaceId: string, data: PromotionRequest) =>
    api.post<ApiResponse<PromotionDto>>(`/workspaces/${workspaceId}/promotions`, data),
};
