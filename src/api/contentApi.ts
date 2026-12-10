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

export type ContentChannel = 'shopee' | 'tiktok_shop';
export type ContentSeverity = 'critical' | 'warning' | 'info';
export type ContentScope = 'law_vn' | ContentChannel;

export interface ContentRuleHitDto {
  code: string;
  matched: string;
  start: number;
  end: number;
  severity: ContentSeverity;
  scope: ContentScope;
  label: string;
  source: string;
  sourceUrl: string | null;
  reason: string;
  replacement: string | null;
}

export interface ContentRulePackDto {
  version: string;
  effectiveFrom: string;
  reviewNote: string | null;
  labels: string[];
}

export interface ContentScanRequest {
  text: string;
  channel: ContentChannel;
}

export interface ContentScanDto {
  rulePack: ContentRulePackDto;
  channel: ContentChannel;
  hits: ContentRuleHitDto[];
  criticalCount: number;
  warningCount: number;
  rewritten: string;
  rewriteClean: boolean;
}

export const contentApi = {
  scan: (workspaceId: string, body: ContentScanRequest, signal?: AbortSignal) =>
    api.post<ApiResponse<ContentScanDto>>(`/workspaces/${workspaceId}/content-checks/scan`, body, { signal }),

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
