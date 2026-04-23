import axios, { type AxiosError } from "axios";
import type { ApiError } from "@/types";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  headers: { "Content-Type": "application/json" },
  timeout: 15_000,
});

// Token getter — se inyecta desde el provider
let tokenGetter: (() => string | undefined) | null = null;

export function setTokenGetter(fn: () => string | undefined) {
  tokenGetter = fn;
}

// Request interceptor: inyecta Bearer token
apiClient.interceptors.request.use((config) => {
  const token = tokenGetter?.();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: manejo de errores
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiError>) => {
    if (error.response?.status === 401) {
      // Token expirado — redirigir a login
      window.location.href = "/";
    }
    return Promise.reject(error);
  }
);

export default apiClient;
