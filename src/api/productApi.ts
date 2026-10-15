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
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export const productApi = {
  getProducts: (workspaceId: string, page = 0, size = 20, search?: string) =>
    api.get<ApiResponse<PageResponse<ProductDto>>>(
      `/workspaces/${workspaceId}/products`,
      { params: { page, size, ...(search ? { search } : {}) } }
    ),

  getProduct: (workspaceId: string, productId: string) =>
    api.get<ApiResponse<ProductDto>>(`/workspaces/${workspaceId}/products/${productId}`),

  createProduct: (workspaceId: string, data: ProductRequest) =>
    api.post<ApiResponse<ProductDto>>(`/workspaces/${workspaceId}/products`, data),

  updateProduct: (workspaceId: string, productId: string, data: ProductRequest) =>
    api.put<ApiResponse<ProductDto>>(`/workspaces/${workspaceId}/products/${productId}`, data),

  deleteProduct: (workspaceId: string, productId: string) =>
    api.delete<ApiResponse<void>>(`/workspaces/${workspaceId}/products/${productId}`),
};
