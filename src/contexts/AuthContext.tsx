import React, { createContext, useState, useEffect, useCallback, useRef } from 'react';
import { authApi, AuthResponseData } from '../api/authApi';
import { setUser, setWorkspace, clearStorage } from '../utils/tokenStorage';
import { setTokenAccessors } from '../api/axiosInstance';

interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarInitials: string;
  platformAdmin?: boolean;
}

interface AuthWorkspace {
  id: string;
  name: string;
  planCode: string;
  planName: string;
}

export interface GoogleLoginResult {
  isNewUser: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  workspace: AuthWorkspace | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginWithCredentials: (email: string, password: string) => Promise<void>;
  registerUser: (data: { email: string; password: string; name: string; workspaceName: string }) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<GoogleLoginResult>;
  acceptInvitation: (token: string, name?: string, password?: string) => Promise<void>;
  switchWorkspace: (workspaceId: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  workspace: null,
  isAuthenticated: false,
  isLoading: true,
  loginWithCredentials: async () => {},
  registerUser: async () => {},
  loginWithGoogle: async () => ({ isNewUser: false }),
  acceptInvitation: async () => {},
  switchWorkspace: async () => {},
  logout: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [workspace, setWorkspaceState] = useState<AuthWorkspace | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const accessTokenRef = useRef<string | null>(null);

  useEffect(() => {
    setTokenAccessors(
      () => accessTokenRef.current,
      (token) => { accessTokenRef.current = token; }
    );
  }, []);

  const handleAuthResponse = useCallback((response: AuthResponseData) => {
    accessTokenRef.current = response.accessToken;
    setUser(response.user);
    setWorkspace(response.workspace);
    setUserState(response.user as AuthUser);
    setWorkspaceState(response.workspace as AuthWorkspace);
  }, []);

  useEffect(() => {
    authApi.refresh()
      .then(({ data }) => {
        handleAuthResponse(data.data);
      })
      .catch(() => {
        accessTokenRef.current = null;
        clearStorage();
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [handleAuthResponse]);

  const loginWithCredentials = useCallback(async (email: string, password: string) => {
    const { data } = await authApi.login(email, password);
    handleAuthResponse(data.data);
  }, [handleAuthResponse]);

  const registerUser = useCallback(async (registerData: { email: string; password: string; name: string; workspaceName: string }) => {
    const { data } = await authApi.register(registerData);
    handleAuthResponse(data.data);
  }, [handleAuthResponse]);

  const loginWithGoogle = useCallback(async (credential: string): Promise<GoogleLoginResult> => {
    const response = await authApi.google(credential);
    handleAuthResponse(response.data.data);
    return { isNewUser: response.status === 201 };
  }, [handleAuthResponse]);

  const acceptInvitation = useCallback(async (token: string, name?: string, password?: string) => {
    const { data } = await authApi.acceptInvitation({ token, name, password });
    handleAuthResponse(data.data);
  }, [handleAuthResponse]);

  const switchWorkspace = useCallback(async (workspaceId: string) => {
    const { data } = await authApi.switchWorkspace(workspaceId);
    handleAuthResponse(data.data);
  }, [handleAuthResponse]);

  const logout = useCallback(async () => {
    await authApi.logout().catch(() => undefined);
    accessTokenRef.current = null;
    clearStorage();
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
        loginWithCredentials,
        registerUser,
        loginWithGoogle,
        acceptInvitation,
        switchWorkspace,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
