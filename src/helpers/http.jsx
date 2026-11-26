import axios from "axios";
import { refreshAccessToken } from "./authFetch";

export const attachRefreshInterceptor = (instance) => {
  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;
      if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
        originalRequest._retry = true;
        const refreshed = await refreshAccessToken();
        if (refreshed) {
          const newToken = localStorage.getItem("token") || localStorage.getItem("mall-token");
          if (newToken) {
            originalRequest.headers = {
              ...(originalRequest.headers || {}),
              Authorization: `Bearer ${newToken}`,
            };
          }
          return instance(originalRequest);
        }
      }
      return Promise.reject(error);
    }
  );
  return instance;
};

const http = () => {
  let options = {
    baseURL: import.meta.env.VITE_BASE_URL,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "Access-Control-Allow-Origin": "*",
    },
  };
  const token = localStorage.getItem("token") || localStorage.getItem("mall-token");
  if (token) {
    options.headers.Authorization = `Bearer ${token}`;
  }
  return attachRefreshInterceptor(axios.create(options));
};

export default http;
