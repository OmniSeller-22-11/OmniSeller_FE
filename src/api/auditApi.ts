import api from './axiosInstance';
import type { ApiResponse } from './authApi';

export interface AuditLogResponseDto {
  id: number;
  actionType: string;
  description: string;
  membershipId: string;
  memberName: string | null;
  memberRole: string | null;
  shopId: string | null;
  beforeValue: Record<string, unknown> | null;
  afterValue: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
}

export interface PageResponseDto<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export interface AuditLogFilters {
  membershipId?: string;
  actionType?: string;
  from?: string;
  to?: string;
  keyword?: string;
  page?: number;
  size?: number;
}

export const auditApi = {
  getActivityLog: (workspaceId: string, filters: AuditLogFilters = {}) => {
    const params = new URLSearchParams();
    if (filters.membershipId) params.set('membershipId', filters.membershipId);
    if (filters.actionType) params.set('actionType', filters.actionType);
    if (filters.from) params.set('from', filters.from);
    if (filters.to) params.set('to', filters.to);
    if (filters.keyword) params.set('keyword', filters.keyword);
    params.set('page', String(filters.page ?? 0));
    params.set('size', String(filters.size ?? 20));

    return api.get<ApiResponse<PageResponseDto<AuditLogResponseDto>>>(
      `/workspaces/${workspaceId}/audit-log?${params.toString()}`
    );
  },
};
