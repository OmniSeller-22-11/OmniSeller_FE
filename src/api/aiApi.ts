import api from './axiosInstance';
import type { ApiResponse } from './authApi';

export interface AiInteractionResponse {
  id: string;
  membershipId: string;
  productId: string | null;
  shopId: string | null;
  contextLabel: string | null;
  selectedText: string;
  userQuestion: string;
  verdict: 'ok' | 'needs_improvement' | 'risky' | null;
  riskLevel: 'low' | 'medium' | 'high' | null;
  aiReason: string | null;
  aiSuggestion: string | null;
  userAction: 'applied' | 'copied' | 'dismissed' | null;
  createdAt: string;
}

export interface AiReminderResponse {
  id: string;
  reminderType: 'ads_below_breakeven' | 'stock_low' | 'missing_keywords';
  severity: 'critical' | 'warning' | 'info';
  targetProductId: string | null;
  title: string;
  subtitle: string | null;
  actionLabel: string | null;
  status: 'open' | 'dismissed' | 'resolved';
  createdAt: string;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export interface AskAiRequest {
  productId?: string;
  shopId?: string;
  contextLabel?: string;
  selectedText: string;
  userQuestion: string;
}

export const aiApi = {
  askAi: (workspaceId: string, data: AskAiRequest) =>
    api.post<ApiResponse<AiInteractionResponse>>(`/workspaces/${workspaceId}/ai/ask`, data),

  getHistory: (membershipId: string, search?: string, page = 0, size = 20) =>
    api.get<ApiResponse<PageResponse<AiInteractionResponse>>>(`/memberships/${membershipId}/ai/history`, {
      params: { search: search || '', page, size },
    }),

  getInteraction: (id: string) =>
    api.get<ApiResponse<AiInteractionResponse>>(`/ai/interactions/${id}`),

  updateAction: (id: string, action: 'applied' | 'copied' | 'dismissed') =>
    api.patch<ApiResponse<AiInteractionResponse>>(`/ai/interactions/${id}/action`, { action }),

  getReminders: (workspaceId: string) =>
    api.get<ApiResponse<AiReminderResponse[]>>(`/workspaces/${workspaceId}/ai/reminders`),

  dismissReminder: (id: string) =>
    api.patch<ApiResponse<void>>(`/ai/reminders/${id}/dismiss`),

  resolveReminder: (id: string) =>
    api.patch<ApiResponse<void>>(`/ai/reminders/${id}/resolve`),
};
