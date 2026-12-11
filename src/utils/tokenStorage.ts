const USER_KEY = 'omni_user';
const WORKSPACE_KEY = 'omni_workspace';

export function setUser(user: { id: string; email: string; name: string; avatarInitials: string }) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getUser() {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function setWorkspace(workspace: { id: string; name: string; planCode: string; planName: string; role?: string; onboardingStep?: string }) {
  localStorage.setItem(WORKSPACE_KEY, JSON.stringify(workspace));
}

export function getWorkspace() {
  const raw = localStorage.getItem(WORKSPACE_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function clearStorage() {
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(WORKSPACE_KEY);
}
