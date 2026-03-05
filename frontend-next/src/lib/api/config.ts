import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from "axios";

// Create base axios instance
export const apiClient: AxiosInstance = axios.create({
  baseURL: "http://localhost:3050/api",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // Include cookies for authentication
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    // Get token from localStorage if available
    const token = localStorage.getItem("authToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Handle common error scenarios
    if (error.response?.status === 401) {
      // Only redirect to login if not already on login/register pages
      const currentPath = window.location.pathname;
      const isAuthPage =
        currentPath === "/login" || currentPath === "/register";

      if (!isAuthPage) {
        // Unauthorized - clear auth token and redirect to login
        localStorage.removeItem("authToken");
        window.location.href = "/login";
      }
    }

    // Standardize error format
    const errorMessage =
      error.response?.data?.error?.message ||
      error.message ||
      "An error occurred";
    return Promise.reject(new Error(errorMessage));
  },
);

// API Error class for better error handling
export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number,
    public data?: any,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Generic API request wrapper
export const apiRequest = async <T>(config: AxiosRequestConfig): Promise<T> => {
  try {
    const response = await apiClient(config);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new ApiError(
        error.response?.data?.message || error.message,
        error.response?.status,
        error.response?.data,
      );
    }
    throw error;
  }
};
