import api from './axiosInstance';
import type { ApiResponse } from './authApi';

export interface ContentCheckDto {
  id: string;
  productListingId: string;
  score: number;
  maxScore: number;
  bannedWordsResult: string;
  bannedWordsDetail: Record<string, unknown>;
  titleLengthResult: string;
  seoKeywordsResult: string;
  seoKeywordsDetail: Record<string, unknown>;
  listingRulesResult: string;
  formattingResult: string;
  checkedAt: string;
}

export const contentApi = {
  getByWorkspace: (workspaceId: string) =>
    api.get<ApiResponse<ContentCheckDto[]>>(`/workspaces/${workspaceId}/content-checks`),

  getByProductListing: (workspaceId: string, productListingId: string) =>
    api.get<ApiResponse<ContentCheckDto[]>>(
      `/workspaces/${workspaceId}/content-checks/listing/${productListingId}`
    ),

  triggerCheck: (workspaceId: string, productListingId: string) =>
    api.post<ApiResponse<ContentCheckDto>>(`/workspaces/${workspaceId}/content-checks`, {
      productListingId,
    }),
};
