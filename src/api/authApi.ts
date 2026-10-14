import api from './axiosInstance';

export interface AuthResponseData {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; name: string; avatarInitials: string };
  workspace: { id: string; name: string; planCode: string; planName: string };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string | null;
}

export const authApi = {
  register: (data: { email: string; password: string; name: string; workspaceName: string }) =>
    api.post<ApiResponse<AuthResponseData>>('/auth/register', data),

  login: (email: string, password: string) =>
    api.post<ApiResponse<AuthResponseData>>('/auth/login', { email, password }),

  refresh: (refreshToken: string) =>
    api.post<ApiResponse<AuthResponseData>>('/auth/refresh', { refreshToken }),

  logout: () => api.delete<ApiResponse<void>>('/auth/logout'),
};
