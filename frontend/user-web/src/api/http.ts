import axios from "axios";

import { clearStoredAuth, getStoredAuth, setStoredAuth } from "../utils/storage";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api";

const http = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10000,
});

function redirectToLogin() {
  clearStoredAuth();
  if (window.location.pathname !== "/login") {
    window.location.assign("/login?reason=session-expired");
  }
}

http.interceptors.request.use((config) => {
  const auth = getStoredAuth();
  if (auth?.accessToken) {
    config.headers.Authorization = `Bearer ${auth.accessToken}`;
  }
  return config;
});

http.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config;
    const auth = getStoredAuth();

    if (
      error.response?.status === 401 &&
      auth?.refreshToken &&
      !originalRequest?._retry &&
      !String(originalRequest?.url ?? "").includes("/auth/refresh")
    ) {
      originalRequest._retry = true;
      try {
        const refreshResponse = await axios.post(`${apiBaseUrl}/auth/refresh`, {
          refreshToken: auth.refreshToken,
        });

        const nextAuth = {
          accessToken: refreshResponse.data.data.accessToken,
          refreshToken: refreshResponse.data.data.refreshToken,
          user: refreshResponse.data.data.user,
        };
        setStoredAuth(nextAuth);
        originalRequest.headers.Authorization = `Bearer ${nextAuth.accessToken}`;
        return http(originalRequest);
      } catch {
        redirectToLogin();
      }
    }

    if (error.response?.status === 401) {
      redirectToLogin();
    }

    return Promise.reject(error);
  },
);

export default http;