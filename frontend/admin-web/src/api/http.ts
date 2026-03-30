import axios from "axios";

import { clearStoredAuth, getStoredAuth } from "../utils/storage";

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api",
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
  (error) => {
    if (error.response?.status === 401) {
      redirectToLogin();
    }
    return Promise.reject(error);
  },
);

export default http;