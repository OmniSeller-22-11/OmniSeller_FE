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
  pricing: PermEntry;
  ads: PermEntry;
  promotions: PermEntry;
  reports: PermEntry;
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
  allShops: boolean;
  shopAccess: ShopAccessInfo[];
  permissions: PermissionSetDto;
  inviteExpiresAt: string | null;
  inviteUrl: string | null;
  inviteEmailSent?: boolean | null;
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
  role?: 'manager' | 'staff';
  allShops?: boolean;
  shopIds?: string[];
}

export const workspaceApi = {
  advanceOnboarding: (workspaceId: string, step: 'connect' | 'health' | 'done') =>
    api.patch<ApiResponse<string>>(`/workspaces/${workspaceId}/onboarding`, { step }),

  getMembers: (workspaceId: string) =>
    api.get<ApiResponse<MembershipResponseDto[]>>(`/workspaces/${workspaceId}/members`),

  inviteMember: (workspaceId: string, data: InviteMemberRequest) =>
    api.post<ApiResponse<MembershipResponseDto>>(`/workspaces/${workspaceId}/members/invite`, data),

  updatePermissions: (workspaceId: string, membershipId: string, data: UpdatePermissionRequest) =>
    api.put<ApiResponse<MembershipResponseDto>>(`/workspaces/${workspaceId}/members/${membershipId}/permissions`, data),

  resendInvite: (workspaceId: string, membershipId: string) =>
    api.post<ApiResponse<MembershipResponseDto>>(`/workspaces/${workspaceId}/members/${membershipId}/resend-invite`),

  removeMember: (workspaceId: string, membershipId: string) =>
    api.delete<ApiResponse<void>>(`/workspaces/${workspaceId}/members/${membershipId}`),
};
