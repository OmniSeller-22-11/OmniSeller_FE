import api from './axiosInstance';
import type { ApiResponse } from './authApi';

export type AiVerdictValue = 'ok' | 'needs_improvement' | 'risky';
export type AiConfidenceValue = 'low' | 'medium' | 'high';
export type AiTemplate =
  | 'listing_check'
  | 'price_advice'
  | 'ads_advice'
  | 'report_explain'
  | 'promo_check'
  | 'content_check'
  | 'general_qa';
export type AiUserAction = 'applied' | 'copied' | 'dismissed';

export interface AiAnswerReason {
  text: string;
  evidence_ref: string | null;
}

export interface AiAnswerMetric {
  name: string;
  value: number;
  unit: string;
  source: string;
}

export interface AiAnswerPatch {
  field: string;
  from: string | null;
  to: string;
}

export interface AiAnswerSuggestion {
  title: string;
  rationale: string;
  patch: AiAnswerPatch[];
  impact_vnd: number | null;
}

export interface AiAnswer {
  verdict: AiVerdictValue;
  headline: string;
  reasons: AiAnswerReason[];
  metrics: AiAnswerMetric[];
  suggestions: AiAnswerSuggestion[];
  confidence: AiConfidenceValue;
  rule_refs: string[];
  follow_ups: string[];
}

export interface AiInteractionResponse {
  id: string;
  membershipId: string;
  productId: string | null;
  shopId: string | null;
  contextLabel: string | null;
  selectedText: string;
  userQuestion: string;
  verdict: AiVerdictValue | null;
  riskLevel: 'low' | 'medium' | 'high' | null;
  aiReason: string | null;
  aiSuggestion: string | null;
  userAction: AiUserAction | null;
  createdAt: string;
  template: AiTemplate | null;
  screen: string | null;
  headline: string | null;
  answer: AiAnswer | null;
  confidence: AiConfidenceValue | null;
  cached: boolean;
  fallback: boolean;
  model: string | null;
  dismissReason: string | null;
}

export interface RadarEvidence {
  type: string;
  title: string;
  impactWeekly: number;
  confidence: number;
  basis: string;
}

export interface HealthItem {
  title: string;
  subtitle: string | null;
  impactWeekly: number;
  confidence: number;
  basis: string;
  suggestion: string | null;
  actionPath: string | null;
}

export interface HealthSection {
  key: 'loss_skus' | 'losing_campaigns' | 'listing_violations';
  title: string;
  description: string;
  locked: boolean;
  requiredPlan: string | null;
  failed: boolean;
  count: number;
  weeklyTotal: number;
  items: HealthItem[];
}

export interface HealthReportResponse {
  generatedAt: string;
  ready: boolean;
  shopCount: number;
  syncedShopCount: number;
  firstSyncAt: string | null;
  windowDays: number;
  productCount: number;
  soldProductCount: number;
  sections: HealthSection[];
}

export interface AiReminderResponse {
  id: string;
  reminderType:
    | 'ads_below_breakeven'
    | 'stock_low'
    | 'missing_keywords'
    | 'price_below_breakeven'
    | 'promotion_negative_margin'
    | 'listing_violation'
    | 'shop_sync';
  severity: 'critical' | 'warning' | 'info';
  targetProductId: string | null;
  title: string;
  subtitle: string | null;
  actionLabel: string | null;
  status: 'open' | 'snoozed' | 'dismissed' | 'resolved';
  createdAt: string;
  resolvedAt?: string | null;
  shopId?: string | null;
  targetKey?: string | null;
  impactWeekly?: number | null;
  confidence?: number | null;
  score?: number | null;
  impactBasis?: string | null;
  suggestion?: string | null;
  actionPath?: string | null;
  signals?: RadarEvidence[];
  snoozedUntil?: string | null;
  prepared?: boolean;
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
  template?: AiTemplate;
  screen?: string;
  priceInputs?: AiPriceInputs;
  campaignId?: string;
  promotionId?: string;
  listingInputs?: AiListingInputs;
  reportInputs?: AiReportInputs;
}

export type AiReportMetric = 'gmv' | 'orders' | 'aov' | 'profit' | 'day';

export interface AiReportInputs {
  days?: number;
  metric?: AiReportMetric;
  date?: string;
}

export interface AiListingInputs {
  name?: string;
  description?: string;
  categoryPath?: string;
  tags?: string[];
  images?: string[];
}

export interface AiPriceInputs {
  price?: number;
  costOfGoods?: number;
  shippingCost?: number;
  adCostPerOrder?: number;
  targetMarginPct?: number;
}

export const aiApi = {
  askAi: (workspaceId: string, data: AskAiRequest) =>
    api.post<ApiResponse<AiInteractionResponse>>(`/workspaces/${workspaceId}/ai/ask`, data),

  getHistory: (membershipId: string, search?: string, page = 0, size = 20) =>
    api.get<ApiResponse<PageResponse<AiInteractionResponse>>>(`/memberships/${membershipId}/ai/history`, {
      params: { search: search || '', page, size },
    }),

  askAiStream: (workspaceId: string, data: AskAiRequest) =>
    api.post<ReadableStream<Uint8Array>>(`/workspaces/${workspaceId}/ai/ask/stream`, data, {
      adapter: 'fetch',
      responseType: 'stream',
      headers: { Accept: 'text/event-stream' },
    }),

  getInteraction: (id: string) =>
    api.get<ApiResponse<AiInteractionResponse>>(`/ai/interactions/${id}`),

  updateAction: (id: string, action: AiUserAction, reason?: string) =>
    api.patch<ApiResponse<AiInteractionResponse>>(`/ai/interactions/${id}/action`, { action, reason }),

  getReminders: (workspaceId: string) =>
    api.get<ApiResponse<AiReminderResponse[]>>(`/workspaces/${workspaceId}/ai/reminders`),

  dismissReminder: (id: string) =>
    api.patch<ApiResponse<void>>(`/ai/reminders/${id}/dismiss`),

  resolveReminder: (id: string) =>
    api.patch<ApiResponse<void>>(`/ai/reminders/${id}/resolve`),

  snoozeReminder: (id: string, days: number) =>
    api.patch<ApiResponse<AiReminderResponse>>(`/ai/reminders/${id}/snooze`, { days }),

  openReminder: (workspaceId: string, id: string) =>
    api.post<ApiResponse<AiInteractionResponse | null>>(`/workspaces/${workspaceId}/ai/reminders/${id}/open`),

  getHealthReport: (workspaceId: string) =>
    api.get<ApiResponse<HealthReportResponse>>(`/workspaces/${workspaceId}/ai/health-report`),

  scanReminders: (workspaceId: string) =>
    api.post<ApiResponse<AiReminderResponse[]>>(`/workspaces/${workspaceId}/ai/reminders/scan`),
};
