const ACCESS_TOKEN_KEY = 'omni_access_token';
const REFRESH_TOKEN_KEY = 'omni_refresh_token';
const USER_KEY = 'omni_user';
const WORKSPACE_KEY = 'omni_workspace';

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(WORKSPACE_KEY);
}

export function setUser(user: { id: string; email: string; name: string; avatarInitials: string }) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getUser() {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function setWorkspace(workspace: { id: string; name: string; planCode: string; planName: string }) {
  localStorage.setItem(WORKSPACE_KEY, JSON.stringify(workspace));
}

export function getWorkspace() {
  const raw = localStorage.getItem(WORKSPACE_KEY);
  return raw ? JSON.parse(raw) : null;
}
