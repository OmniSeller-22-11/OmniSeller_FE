import api from './axiosInstance';

export interface AuthResponseData {
  accessToken: string;
  user: { id: string; email: string; name: string; avatarInitials: string; platformAdmin?: boolean };
  workspace: { id: string; name: string; planCode: string; planName: string };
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
};
