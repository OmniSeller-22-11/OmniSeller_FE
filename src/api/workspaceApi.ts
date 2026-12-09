import api from './axiosInstance';
import type { ApiResponse } from './authApi';

export interface ShopAccessInfo {
  shopId: string;
  shopName: string;
  channel: string;
}

export interface PermEntry {
  view: boolean;
  edit: boolean;
}

export interface PermissionSetDto {
  products: PermEntry;
  stores: PermEntry;
  aiTasks: PermEntry;
  settings: PermEntry;
}

export interface MembershipResponseDto {
  id: string;
  userName: string;
  email: string;
  avatarInitials: string;
  role: string;
  status: string;
  lastActiveAt: string | null;
  shopAccess: ShopAccessInfo[];
  permissions: PermissionSetDto;
}

export interface InviteMemberRequest {
  email: string;
  role: string;
  shopIds: string[];
}

export interface UpdatePermissionRequest {
  permissions: Array<{
    module: string;
    canView: boolean;
    canEdit: boolean;
  }>;
}

export const workspaceApi = {
  getMembers: (workspaceId: string) =>
    api.get<ApiResponse<MembershipResponseDto[]>>(`/workspaces/${workspaceId}/members`),

  inviteMember: (workspaceId: string, data: InviteMemberRequest) =>
    api.post<ApiResponse<MembershipResponseDto>>(`/workspaces/${workspaceId}/members/invite`, data),

  updatePermissions: (workspaceId: string, membershipId: string, data: UpdatePermissionRequest) =>
    api.put<ApiResponse<void>>(`/workspaces/${workspaceId}/members/${membershipId}/permissions`, data),

  removeMember: (workspaceId: string, membershipId: string) =>
    api.delete<ApiResponse<void>>(`/workspaces/${workspaceId}/members/${membershipId}`),
};
