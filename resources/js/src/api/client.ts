import axios from "axios";

const TOKEN_KEY = "shiftbridge_auth_token";

export function getAuthToken(): string | null {
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken(): void {
  window.localStorage.removeItem(TOKEN_KEY);
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  headers: {
    Accept: "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();

  if (token) {
    const headers: any = config.headers ?? {};

    if (typeof headers.set === "function") {
      headers.set("Authorization", `Bearer ${token}`);
    } else {
      headers.Authorization = `Bearer ${token}`;
    }

    config.headers = headers;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;

    if (status === 401) {
      clearAuthToken();

      if (window.location.pathname !== "/auth" && window.location.pathname !== "/admin/login") {
        window.location.assign("/auth");
      }
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error: any): string {
  const base =
    error?.response?.data?.message ||
    error?.response?.data?.error?.message ||
    error?.message ||
    "Request failed.";

  const errs = error?.response?.data?.errors;
  if (error?.response?.status === 422 && errs && typeof errs === "object" && !Array.isArray(errs)) {
    for (const [field, messages] of Object.entries(errs)) {
      if (Array.isArray(messages) && messages[0]) {
        return `${String(messages[0])} (${field})`;
      }
    }
  }

  return base;
}

export function unwrapData<T = any>(response: { data?: { data?: T } }): T {
  return (response?.data?.data as T) ?? (null as T);
}
