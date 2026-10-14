import React, { createContext, useState, useEffect, useCallback } from 'react';
import { authApi, AuthResponseData } from '../api/authApi';
import {
  getAccessToken, getUser, getWorkspace,
  setTokens, setUser, setWorkspace, clearTokens,
} from '../utils/tokenStorage';

interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarInitials: string;
}

interface AuthWorkspace {
  id: string;
  name: string;
  planCode: string;
  planName: string;
}

interface AuthContextType {
  user: AuthUser | null;
  workspace: AuthWorkspace | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (response: AuthResponseData) => void;
  loginWithCredentials: (email: string, password: string) => Promise<void>;
  registerUser: (data: { email: string; password: string; name: string; workspaceName: string }) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  workspace: null,
  isAuthenticated: false,
  isLoading: true,
  login: () => {},
  loginWithCredentials: async () => {},
  registerUser: async () => {},
  logout: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [workspace, setWorkspaceState] = useState<AuthWorkspace | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = getAccessToken();
    const savedUser = getUser();
    const savedWorkspace = getWorkspace();
    if (token && savedUser && savedWorkspace) {
      setUserState(savedUser);
      setWorkspaceState(savedWorkspace);
    }
    setIsLoading(false);
  }, []);

  const login = useCallback((response: AuthResponseData) => {
    setTokens(response.accessToken, response.refreshToken);
    setUser(response.user);
    setWorkspace(response.workspace);
    setUserState(response.user as AuthUser);
    setWorkspaceState(response.workspace as AuthWorkspace);
  }, []);

  const loginWithCredentials = useCallback(async (email: string, password: string) => {
    const { data } = await authApi.login(email, password);
    login(data.data);
  }, [login]);

  const registerUser = useCallback(async (registerData: { email: string; password: string; name: string; workspaceName: string }) => {
    const { data } = await authApi.register(registerData);
    login(data.data);
  }, [login]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore — clear tokens anyway
    }
    clearTokens();
    setUserState(null);
    setWorkspaceState(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        workspace,
        isAuthenticated: !!user,
        isLoading,
        login,
        loginWithCredentials,
        registerUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
