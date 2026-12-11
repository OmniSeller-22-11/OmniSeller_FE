import api from './axiosInstance';
import type { ApiResponse } from './authApi';

export interface AiCostDayDto {
  day: string;
  costUsd: number;
  requests: number;
  cached: number;
  fallbacks: number;
  tokens: number;
  background: number;
}

export interface AiCostWorkspaceDto {
  workspaceId: string;
  workspaceName: string;
  costUsd: number;
  requests: number;
  background: number;
}

export interface AiCostBudgetDto {
  spentUsd: number;
  budgetUsd: number | null;
  ratioPct: number | null;
  status: 'ok' | 'warn' | 'over';
}

export interface AiCostReportDto {
  days: number;
  totalCostUsd: number;
  requests: number;
  background: number;
  cachedPct: number | null;
  fallbackPct: number | null;
  costPerRequestUsd: number | null;
  latencyP95Ms: number | null;
  today: AiCostBudgetDto;
  month: AiCostBudgetDto;
  daily: AiCostDayDto[];
  topWorkspaces: AiCostWorkspaceDto[];
  provider: string;
  model: string | null;
}

export const adminApi = {
  getAiCosts: (days: number) => api.get<ApiResponse<AiCostReportDto>>('/admin/ai-costs', { params: { days } }),
};
