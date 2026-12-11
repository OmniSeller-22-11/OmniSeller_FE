import api from './axiosInstance';
import type { ApiResponse } from './authApi';
import type { ListingCriterionDto } from './productApi';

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

export interface ListingAuditRowDto {
  productId: string;
  productName: string;
  productSku: string | null;
  channel: string;
  shopNames: string[];
  score: number;
  criteria: ListingCriterionDto[];
  criticalRuleCount: number;
  warningRuleCount: number;
  ruleHits: ContentRuleHitDto[];
  needsFix: boolean;
}

export interface ListingAuditReportDto {
  rows: ListingAuditRowDto[];
  averageScore: number | null;
  needsFixCount: number;
  bannedCount: number;
  unlistedCount: number;
  truncated: boolean;
  rulesVersion: string | null;
  passScore: number;
}

export const contentApi = {
  scan: (workspaceId: string, body: ContentScanRequest, signal?: AbortSignal) =>
    api.post<ApiResponse<ContentScanDto>>(`/workspaces/${workspaceId}/content-checks/scan`, body, { signal }),

  getListingAudit: (workspaceId: string) =>
    api.get<ApiResponse<ListingAuditReportDto>>(`/workspaces/${workspaceId}/content-checks/listings`),
};
