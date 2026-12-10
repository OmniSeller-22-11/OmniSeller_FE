import api from './axiosInstance';
import type { ApiResponse } from './authApi';

export interface ShopResponseDto {
  id: string;
  channel: string;
  shopName: string;
  externalShopId: string;
  connectionStatus: string;
  lastSyncedAt: string | null;
  productCount: number | null;
}

export type ImportReportType = 'orders' | 'products' | 'ads';

export interface SyncRowErrorDto {
  row: number | null;
  message: string;
}

export interface SyncJobDto {
  id: number;
  jobType: string;
  source: string;
  status: 'queued' | 'running' | 'retrying' | 'completed' | 'failed';
  totalItems: number;
  processedItems: number;
  failedItems: number;
  attempts: number;
  errorMessage: string | null;
  errors: SyncRowErrorDto[];
  queuedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  nextRunAt: string | null;
}

export interface ShopRequest {
  channel: string;
  shopName: string;
  externalShopId: string;
}

export const shopApi = {
  getShops: (workspaceId: string) =>
    api.get<ApiResponse<ShopResponseDto[]>>(`/workspaces/${workspaceId}/shops`),

  connectShop: (workspaceId: string, data: ShopRequest) =>
    api.post<ApiResponse<ShopResponseDto>>(`/workspaces/${workspaceId}/shops`, data),

  disconnectShop: (workspaceId: string, shopId: string) =>
    api.delete<ApiResponse<void>>(`/workspaces/${workspaceId}/shops/${shopId}`),

  triggerSync: (workspaceId: string, shopId: string) =>
    api.post<ApiResponse<SyncJobDto>>(`/workspaces/${workspaceId}/shops/${shopId}/sync`),

  importFile: (workspaceId: string, shopId: string, reportType: ImportReportType, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post<ApiResponse<SyncJobDto>>(`/workspaces/${workspaceId}/shops/${shopId}/imports`, form, {
      params: { reportType },
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  getSyncJob: (workspaceId: string, shopId: string, jobId: number) =>
    api.get<ApiResponse<SyncJobDto>>(`/workspaces/${workspaceId}/shops/${shopId}/sync-jobs/${jobId}`),

  reconnectShop: (workspaceId: string, shopId: string) =>
    api.post<ApiResponse<ShopResponseDto>>(`/workspaces/${workspaceId}/shops/${shopId}/reconnect`),
};
