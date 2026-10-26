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
  totalGmv: number;
  totalOrders: number;
  totalNetProfit: number;
  avgRoas: number;
}

export interface DailyBreakdownDto {
  date: string;        // yyyy-MM-dd
  gmv: number;
  orders: number;
  netProfit: number;
}

export const reportApi = {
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
