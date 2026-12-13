import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { TokenResponse } from '../types/galeria';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';
const CLIENT_ID = import.meta.env.VITE_OAUTH_CLIENT_ID || 'grupoAWebClient2026';
const CLIENT_SECRET = import.meta.env.VITE_OAUTH_CLIENT_SECRET || 'GpA#84mR6tK9vN2wQ5xJ';

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'galeria_access_token',
  REFRESH_TOKEN: 'galeria_refresh_token',
  USER: 'galeria_user',
  EMPRESA_ID: 'galeria_empresa_id',
  EMPRESA_NOME: 'galeria_empresa_nome',
} as const;

export const api = axios.create({
  baseURL: API_URL,
  timeout: 600000,
});

export function getBasicAuthHeader(): string {
  return 'Basic ' + btoa(`${CLIENT_ID}:${CLIENT_SECRET}`);
}

export function clearSession(): void {
  Object.values(STORAGE_KEYS).forEach((key) => sessionStorage.removeItem(key));
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = sessionStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
  if (token && !config.url?.includes('/oauth/token')) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach((p) => {
    if (error) {
      p.reject(error);
    } else if (token) {
      p.resolve(token);
    }
  });
  failedQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/oauth/token')
    ) {
      const refreshToken = sessionStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
      if (!refreshToken) {
        clearSession();
        window.location.hash = '#/login';
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (newToken: string) => {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
              resolve(api(originalRequest));
            },
            reject,
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const params = new URLSearchParams();
        params.append('grant_type', 'refresh_token');
        params.append('refresh_token', refreshToken);

        const { data } = await axios.post<TokenResponse>(`${API_URL}/oauth/token`, params, {
          headers: {
            Authorization: getBasicAuthHeader(),
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        });

        sessionStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, data.access_token);
        if (data.refresh_token) {
          sessionStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, data.refresh_token);
        }

        processQueue(null, data.access_token);
        originalRequest.headers.Authorization = `Bearer ${data.access_token}`;
        return api(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        clearSession();
        window.location.hash = '#/login';
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
