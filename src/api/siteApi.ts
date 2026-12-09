import api from './axiosInstance';
import type { ApiResponse } from './authApi';
import type { SiteAssetPayload, SiteContent, SiteContentPayload, SiteRevisionSummary } from '../types/site';

export const siteApiBaseUrl = (): string => api.defaults.baseURL ?? '';

export const siteApi = {
  getPublished: () => api.get<ApiResponse<SiteContentPayload>>('/site/content'),

  getDraft: () => api.get<ApiResponse<SiteContentPayload>>('/site/admin/draft'),

  saveDraft: (content: SiteContent) => api.put<ApiResponse<SiteContentPayload>>('/site/admin/draft', { content }),

  publish: (note: string) => api.post<ApiResponse<SiteContentPayload>>('/site/admin/publish', { note }),

  listRevisions: () => api.get<ApiResponse<SiteRevisionSummary[]>>('/site/admin/revisions'),

  restoreRevision: (revisionId: string) =>
    api.post<ApiResponse<SiteContentPayload>>(`/site/admin/revisions/${revisionId}/restore`),

  uploadAsset: (file: Blob, fileName: string) => {
    const form = new FormData();
    form.append('file', file, fileName);
    return api.post<ApiResponse<SiteAssetPayload>>('/site/admin/assets', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};
