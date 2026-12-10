import api from './axiosInstance';
import type { ApiResponse } from './authApi';
import type { PageResponse } from './productApi';

export interface OrderHeaderDto {
  id: string;
  shopId: string;
  externalOrderId: string;
  status: string;
  itemCount: number;
  totalAmount: number;
  orderedAt: string;
  syncedAt: string;
}

export interface ReportSummaryDto {
  days: number;
  totalGmv: number;
  totalOrders: number;
  totalNetProfit: number;
  profitCoveragePct: number | null;
  avgRoas: number | null;
}

export interface DailyBreakdownDto {
  date: string;        // yyyy-MM-dd
  gmv: number;
  orders: number;
  netProfit: number;
}

export interface ReportTotalsDto {
  gmv: number;
  orders: number;
  aov: number;
  cancelledOrders: number;
  cancelledGmv: number;
  profit: number;
  itemRevenue: number;
  costedRevenue: number;
  profitCoveragePct: number | null;
}

export interface ReportChangeDto {
  gmvChange: number;
  gmvChangePct: number | null;
  ordersChange: number;
  aovChange: number;
  ordersEffect: number;
  aovEffect: number;
  profitChange: number;
}

export interface ReportChannelSliceDto {
  channel: string;
  gmv: number;
  orders: number;
  sharePct: number;
  previousGmv: number;
  gmvChange: number;
  profit: number;
  previousProfit: number;
}

export interface ReportSkuSliceDto {
  rank: number;
  productId: string | null;
  sku: string | null;
  name: string | null;
  quantity: number;
  gmv: number;
  sharePct: number;
  previousGmv: number;
  gmvChange: number;
  profit: number | null;
  marginPct: number | null;
}

export interface ReportSkuRemainderDto {
  otherSkuCount: number;
  otherGmv: number;
  otherPreviousGmv: number;
  orderAdjustment: number;
  previousOrderAdjustment: number;
}

export interface ReportDailyPointDto {
  date: string;
  gmv: number;
  orders: number;
  aov: number;
  cancelledOrders: number;
  profit: number;
  current: boolean;
}

export interface ReportAnomalyDto {
  date: string;
  metric: 'gmv' | 'orders';
  direction: 'drop' | 'spike';
  value: number;
  baseline: number;
  deviationPct: number;
}

export interface ReportBreakdownDto {
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  days: number;
  shopId: string | null;
  current: ReportTotalsDto;
  previous: ReportTotalsDto;
  change: ReportChangeDto;
  channels: ReportChannelSliceDto[];
  skus: ReportSkuSliceDto[];
  remainder: ReportSkuRemainderDto;
  lossSkus: ReportSkuSliceDto[];
  lossSkuCount: number;
  missingFeeTypes: string[];
  daily: ReportDailyPointDto[];
  anomalies: ReportAnomalyDto[];
}

export const reportApi = {
  getReportBreakdown: (workspaceId: string, days: number, shopId: string | null) =>
    api.get<ApiResponse<ReportBreakdownDto>>(`/workspaces/${workspaceId}/orders/report-breakdown`, {
      params: { days, shopId: shopId ?? undefined },
    }),

  getOrders: (workspaceId: string, page = 0, size = 20) =>
    api.get<ApiResponse<PageResponse<OrderHeaderDto>>>(
      `/workspaces/${workspaceId}/orders`,
      { params: { page, size } }
    ),

  getReportSummary: (workspaceId: string) =>
    api.get<ApiResponse<ReportSummaryDto>>(`/workspaces/${workspaceId}/orders/report-summary`),

  getDailyBreakdown: (workspaceId: string, days = 30) =>
    api.get<ApiResponse<DailyBreakdownDto[]>>(
      `/workspaces/${workspaceId}/orders/daily-breakdown`,
      { params: { days } }
    ),
};
