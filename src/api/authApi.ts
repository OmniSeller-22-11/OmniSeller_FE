import api from './axiosInstance';

export interface AuthResponseData {
  accessToken: string;
  user: { id: string; email: string; name: string; avatarInitials: string; platformAdmin?: boolean };
  workspace: { id: string; name: string; planCode: string; planName: string; role?: string; onboardingStep?: string };
}

export interface InvitationDto {
  workspaceName: string;
  email: string;
  role: string;
  invitedBy: string | null;
  expiresAt: string | null;
  expired: boolean;
  needsPassword: boolean;
}

export interface WorkspaceSummaryDto {
  id: string;
  name: string;
  planCode: string | null;
  planName: string | null;
  role?: string;
  onboardingStep?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  status: number;
  data: T;
  message: string | null;
  error: string | null;
  timestamp: string;
  path: string | null;
}

export const authApi = {
  register: (data: { email: string; password: string; name: string; workspaceName: string }) =>
    api.post<ApiResponse<AuthResponseData>>('/auth/register', data),

  login: (email: string, password: string) =>
    api.post<ApiResponse<AuthResponseData>>('/auth/login', { email, password }),

  google: (credential: string) =>
    api.post<ApiResponse<AuthResponseData>>('/auth/google', { credential }),

  refresh: () =>
    api.post<ApiResponse<AuthResponseData>>('/auth/refresh', {}, { withCredentials: true }),

  logout: () => api.delete<ApiResponse<void>>('/auth/logout'),

  getInvitation: (token: string) => api.get<ApiResponse<InvitationDto>>(`/auth/invitations/${encodeURIComponent(token)}`),

  acceptInvitation: (data: { token: string; name?: string; password?: string }) =>
    api.post<ApiResponse<AuthResponseData>>('/auth/invitations/accept', data, { withCredentials: true }),

  workspaces: () => api.get<ApiResponse<WorkspaceSummaryDto[]>>('/auth/workspaces'),

  switchWorkspace: (workspaceId: string) =>
    api.post<ApiResponse<AuthResponseData>>(`/auth/switch-workspace/${workspaceId}`, {}, { withCredentials: true }),
};
