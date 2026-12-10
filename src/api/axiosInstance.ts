import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

let accessTokenGetter: () => string | null = () => null;
let accessTokenSetter: (token: string | null) => void = () => {};

export interface FeatureLockDetail {
  feature: string;
  requiredPlan: string | null;
  message: string;
  method: string;
}

let featureLockHandler: (detail: FeatureLockDetail) => void = () => {};

export function setFeatureLockHandler(handler: (detail: FeatureLockDetail) => void) {
  featureLockHandler = handler;
}

export function setTokenAccessors(
  getter: () => string | null,
  setter: (token: string | null) => void
) {
  accessTokenGetter = getter;
  accessTokenSetter = setter;
}

api.interceptors.request.use((config) => {
  const token = accessTokenGetter();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token!);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Don't intercept 401 from the refresh endpoint itself — let it fail
    // naturally to AuthContext's catch handler, preventing redirect loops
    const body = error.response?.data;
    if (error.response?.status === 403 && body?.error === 'FEATURE_LOCKED') {
      featureLockHandler({
        feature: body.data?.feature ?? '',
        requiredPlan: body.data?.requiredPlan ?? null,
        message: body.message ?? '',
        method: (originalRequest?.method ?? 'get').toLowerCase(),
      });
    }

    if (error.response?.status === 401 && originalRequest.url?.includes('/auth/refresh')) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(
          `${api.defaults.baseURL}/auth/refresh`,
          {},
          { withCredentials: true, headers: { 'Content-Type': 'application/json' } }
        );
        const newAccessToken = data.data.accessToken;
        accessTokenSetter(newAccessToken);
        processQueue(null, newAccessToken);
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        accessTokenSetter(null);
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

export default api;
