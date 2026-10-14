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
    api.post<ApiResponse<unknown>>(`/workspaces/${workspaceId}/shops/${shopId}/sync`),

  reconnectShop: (workspaceId: string, shopId: string) =>
    api.post<ApiResponse<ShopResponseDto>>(`/workspaces/${workspaceId}/shops/${shopId}/reconnect`),
};
