import api from './axiosInstance';
import type { ApiResponse } from './authApi';

export interface ProductDto {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  categoryPath: string | null;
  brand: string | null;
  images: string[];
  tags: string[];
  price: number;
  originalPrice: number | null;
  costOfGoods: number | null;
  stock: number;
  stockStatus: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  leadTimeDays: number | null;
}

export interface ProductRequest {
  name: string;
  description?: string;
  categoryPath?: string;
  brand?: string;
  price: number;
  originalPrice?: number;
  costOfGoods?: number;
  stock: number;
  images?: string[];
  tags?: string[];
  leadTimeDays?: number;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface ListingDraftRequest {
  name?: string;
  description?: string;
  categoryPath?: string;
  tags?: string[];
  images?: string[];
  channel?: string;
}

export interface ListingIssueDto {
  code: string;
  severity: 'critical' | 'warning' | 'info';
  message: string;
}

export interface ListingCriterionDto {
  code: 'title' | 'description' | 'keywords' | 'category' | 'images';
  label: string;
  score: number;
  weight: number;
  status: 'pass' | 'warn' | 'fail';
  issues: ListingIssueDto[];
}

export interface ListingCheckDto {
  channel: string;
  rulesVersion: string;
  score: number;
  criteria: ListingCriterionDto[];
  limits: { titleMin: number; titleMax: number; descriptionMin: number; descriptionMax: number; imagesMin: number; imagesRecommended: number; tagsMin: number; categoryDepthMin: number };
  titleLength: number;
  descriptionLength: number;
  imageCount: number;
  tagCount: number;
  categoryDepth: number;
}

export interface ProductChannelDto {
  shopId: string;
  shopName: string;
  channel: string;
  externalSku: string | null;
  externalItemId: string | null;
  channelPrice: number | null;
  channelStock: number | null;
  channelStatus: string | null;
}

export interface ProductOrderLineDto {
  externalOrderId: string;
  orderedAt: string;
  status: string;
  shopId: string;
  quantity: number;
  unitPrice: number;
}

export const productApi = {
  getProducts: (workspaceId: string, page = 0, size = 20, search?: string, shopId?: string) =>
    api.get<ApiResponse<PageResponse<ProductDto>>>(
      `/workspaces/${workspaceId}/products`,
      { params: { page, size, ...(search ? { search } : {}), ...(shopId ? { shopId } : {}) } }
    ),

  getProduct: (workspaceId: string, productId: string) =>
    api.get<ApiResponse<ProductDto>>(`/workspaces/${workspaceId}/products/${productId}`),

  createProduct: (workspaceId: string, data: ProductRequest) =>
    api.post<ApiResponse<ProductDto>>(`/workspaces/${workspaceId}/products`, data),

  updateProduct: (workspaceId: string, productId: string, data: ProductRequest) =>
    api.put<ApiResponse<ProductDto>>(`/workspaces/${workspaceId}/products/${productId}`, data),

  deleteProduct: (workspaceId: string, productId: string) =>
    api.delete<ApiResponse<void>>(`/workspaces/${workspaceId}/products/${productId}`),

  checkListing: (workspaceId: string, data: ListingDraftRequest, signal?: AbortSignal) =>
    api.post<ApiResponse<ListingCheckDto>>(`/workspaces/${workspaceId}/products/listing-check`, data, { signal }),

  getChannels: (workspaceId: string, productId: string) =>
    api.get<ApiResponse<ProductChannelDto[]>>(`/workspaces/${workspaceId}/products/${productId}/channels`),

  getRecentOrders: (workspaceId: string, productId: string, limit = 10) =>
    api.get<ApiResponse<ProductOrderLineDto[]>>(`/workspaces/${workspaceId}/products/${productId}/recent-orders`, { params: { limit } }),
};
