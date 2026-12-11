import api from './axiosInstance';
import type { ApiResponse } from './authApi';

export type FeeType = 'commission' | 'payment' | 'service' | 'tax_vat' | 'tax_pit';

export interface FeeAmountDto {
  type: FeeType;
  ratePct: number;
  amount: number;
  sourceUrl: string | null;
}

export interface ProfitBreakdownDto {
  price: number;
  costOfGoods: number;
  fees: FeeAmountDto[];
  totalFees: number;
  shippingCost: number;
  packagingCost: number;
  shopVoucher: number;
  contributionMargin: number;
  contributionMarginPct: number;
  adCostPerOrder: number;
  profitAfterAds: number;
  profitAfterAdsPct: number;
  deliveredRate: number;
  breakevenRoas: number | null;
  breakevenRoasReported: number | null;
}

export interface PricingRequest {
  shopId: string;
  price: number;
  costOfGoods: number;
  shippingCost?: number;
  packagingCost?: number;
  shopVoucher?: number;
  adCostPerOrder?: number;
  categoryCode?: string;
  deliveredRatePct?: number;
  targetMarginPct?: number;
}

export interface PricingResponseDto {
  breakdown: ProfitBreakdownDto;
  missingFeeTypes: FeeType[];
  breakevenPrice: number | null;
  targetMarginPct: number | null;
  priceForTargetMargin: number | null;
  targetRoas: number | null;
  targetRoasReported: number | null;
}

export interface ProductProfitRowDto {
  productId: string;
  productName: string;
  productSku: string | null;
  shopId: string;
  shopName: string;
  channel: string;
  price: number | null;
  costOfGoods: number | null;
  shippingCost: number;
  adCostPerOrder: number;
  profitPerOrder: number | null;
  marginPct: number | null;
  breakevenPrice: number | null;
  missingFeeTypes: FeeType[];
}

export interface ProductProfitReportDto {
  rows: ProductProfitRowDto[];
  pricedCount: number;
  losingCount: number;
  averageMarginPct: number | null;
  averageProfitPerOrder: number | null;
  missingCostCount: number;
  unlistedCount: number;
  truncated: boolean;
  targetMarginPct: number;
}

export const pricingApi = {
  calculate: (workspaceId: string, data: PricingRequest, signal?: AbortSignal) =>
    api.post<ApiResponse<PricingResponseDto>>(`/workspaces/${workspaceId}/pricing/calculate`, data, { signal }),

  getProducts: (workspaceId: string) =>
    api.get<ApiResponse<ProductProfitReportDto>>(`/workspaces/${workspaceId}/pricing/products`),
};
