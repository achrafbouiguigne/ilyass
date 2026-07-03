import axios from "axios";
import { getSecure, saveSecure, deleteSecure } from "../utils/secureStore";

// NOTE: When debugging Expo on a physical device, update this IP address
// to match your computer's local network IP address (e.g. "192.168.1.100").
export const API_URL = "http://192.168.1.100:5000/api";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
    "x-client-type": "mobile",
  },
});

let accessToken: string | null = null;
let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

export const getAccessToken = () => accessToken;

api.interceptors.request.use(
  async (config) => {
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    
    // Retrieve the refresh token from iOS Keychain/Android Keystore
    const refreshToken = await getSecure("refreshToken");
    if (refreshToken) {
      config.headers["x-refresh-token"] = refreshToken;
    }
    
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Trigger token refreshing only when status is 401 Unauthorized
    if (error.response?.status === 401 && !originalRequest._retry) {
      const errCode = error.response.data?.errors?.code;

      if (errCode === "TOKEN_EXPIRED") {
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then((token) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              return api(originalRequest);
            })
            .catch((err) => Promise.reject(err));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          const refreshToken = await getSecure("refreshToken");
          if (!refreshToken) {
            throw new Error("No refresh token stored.");
          }

          const response = await axios.post(
            `${API_URL}/auth/refresh`,
            {},
            {
              headers: {
                "x-client-type": "mobile",
                "x-refresh-token": refreshToken,
              },
            }
          );

          const { accessToken: newAccessToken, refreshToken: newRefreshToken } =
            response.data.data;
          
          setAccessToken(newAccessToken);
          await saveSecure("refreshToken", newRefreshToken);

          processQueue(null, newAccessToken);
          isRefreshing = false;

          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          originalRequest.headers["x-refresh-token"] = newRefreshToken;
          return api(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError, null);
          isRefreshing = false;
          
          setAccessToken(null);
          await deleteSecure("refreshToken");
          
          // Dispatch a custom event to notify components of authentication termination
          return Promise.reject(refreshError);
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
