import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { normalizeProfileImageUrlsDeep } from "@/lib/profile-image";

const extraHeaders = {
  // "x-api-key": import.meta.env.VITE_TEST_API_KEY,
  // source: import.meta.env.VITE_SOURCE,
};

const axiosRequestConfig: AxiosRequestConfig = {
  baseURL: "/api",
  responseType: "json",
  headers: {
    "Content-Type": "application/json",
    // "Access-Control-Allow-Origin": "*",
    ...extraHeaders,
  },
};

const apiClient: AxiosInstance = axios.create(axiosRequestConfig);

// Add request interceptor to include Clerk session token
apiClient.interceptors.request.use(
  async (config) => {
    const token = await getClerkToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Upgrade profile image URLs to high-res variants in all API responses.
apiClient.interceptors.response.use(
  (response) => {
    if (response?.data) {
      normalizeProfileImageUrlsDeep(response.data);
    }
    return response;
  },
  (error) => Promise.reject(error)
);

export default apiClient;
