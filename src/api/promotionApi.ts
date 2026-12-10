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
  usageLimit: number | null;
  platformVoucherCost: number;
  skuCount: number | null;
  lossSkuCount: number | null;
  lowSkuCount: number | null;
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
  usageLimit?: number;
  platformVoucherCost?: number;
}

export interface PromotionSimulationRequest {
  promoType: string;
  discountMode: string;
  discountValue: number;
  maxDiscount?: number;
  minOrderValue?: number;
  usageLimit?: number;
  platformVoucherCost?: number;
  startsAt?: string;
  endsAt?: string;
  shopId: string;
  productIds?: string[];
  targetMarginPct?: number;
  excludePromotionId?: string;
}

export type PromotionImpact = 'loss' | 'low' | 'good' | 'no_cost';

export interface PromotionSkuResultDto {
  productId: string;
  sku: string;
  name: string;
  price: number;
  costOfGoods: number | null;
  unitsPerOrder: number;
  orderValue: number;
  discount: number;
  profitBefore: number | null;
  profitAfter: number | null;
  marginAfterPct: number | null;
  impact: PromotionImpact;
}

export interface PromotionCheckDto {
  code: string;
  severity: 'critical' | 'warning' | 'info';
  message: string;
}

export interface PromotionSimulationDto {
  shopId: string;
  promoType: string;
  discountMode: string;
  discountValue: number;
  maxDiscount: number | null;
  minOrderValue: number | null;
  usageLimit: number | null;
  platformVoucherCost: number;
  targetMarginPct: number;
  skus: PromotionSkuResultDto[];
  checks: PromotionCheckDto[];
  skuCount: number;
  lossSkuCount: number;
  lowSkuCount: number;
  missingCostCount: number;
  maxDiscountPerOrder: number | null;
  maxBudget: number | null;
  safeDiscountValue: number | null;
  safeMaxDiscount: number | null;
  missingFeeTypes: string[];
}

export const promotionApi = {
  getByWorkspace: (workspaceId: string) =>
    api.get<ApiResponse<PromotionDto[]>>(`/workspaces/${workspaceId}/promotions`),

  getById: (workspaceId: string, promotionId: string) =>
    api.get<ApiResponse<PromotionDto>>(`/workspaces/${workspaceId}/promotions/${promotionId}`),

  create: (workspaceId: string, data: PromotionRequest) =>
    api.post<ApiResponse<PromotionDto>>(`/workspaces/${workspaceId}/promotions`, data),

  simulate: (workspaceId: string, data: PromotionSimulationRequest, signal?: AbortSignal) =>
    api.post<ApiResponse<PromotionSimulationDto>>(`/workspaces/${workspaceId}/promotions/simulate`, data, { signal }),

  getSimulation: (workspaceId: string, promotionId: string) =>
    api.get<ApiResponse<PromotionSimulationDto>>(`/workspaces/${workspaceId}/promotions/${promotionId}/simulation`),
};
