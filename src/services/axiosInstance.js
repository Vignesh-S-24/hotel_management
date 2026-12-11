import axios from "axios";
import { toast } from "react-toastify";

const instance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
});

const getErrorMessage = (error) => {
  if (!error) return "Something went wrong";

  if (error.response) {
    const data = error.response.data;

    if (Array.isArray(data?.errors) && data.errors.length > 0) {
      return data.errors
        .map((err) =>
          err.field ? `${err.field}: ${err.message}` : err.message,
        )
        .join("\n");
    }

    if (data?.message) {
      return data.message;
    }

    if (data?.error?.message) {
      return data.error.message;
    }
    return error.message || "Something went wrong";
  }

  if (error.request) {
    return "Not able to connect server. Verify your network connection";
  }

  return error.message || "Something went wrong";
};

instance.interceptors.request.use(
  function (config) {
    if (config?.url?.endsWith("login")) {
      config.headers["Content-Type"] = "application/json";
    }
    const token = localStorage.getItem("accessToken");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  function (error) {
    toast.error(error.message || "Request error");
    return Promise.reject(error);
  },
);

instance.interceptors.response.use(
  function (response) {
    if (
      response.data?.statusCode === 200 ||
      response.data?.statusCode === 201 ||
      response.status === 200 ||
      response.status === 201
    ) {
      if (
        response.data?.message &&
        response.config.method !== "get" &&
        !response.config.url?.includes("/auth/refresh")
      ) {
        toast.success(response.data.message);
      }
      return response.data;
    }
    return Promise.reject(response);
  },
  async function (error) {
    const originalRequest = error.config;

    if (
      !originalRequest?.skipAuthRefresh &&
      ((error?.response?.status === 403 && !originalRequest?._retry) ||
        (error?.response?.status === 401 && !originalRequest?._retry))
    ) {
      originalRequest._retry = true;
      try {
        const refreshToken = localStorage.getItem("refreshToken");
        if (refreshToken) {
          const base = import.meta.env.VITE_API_BASE_URL || "";
          const refreshRes = await instance.post(
            "/auth/refresh",
            { refreshToken },
            { baseURL: base, skipAuthRefresh: true },
          );
          const newAccess = refreshRes?.data?.accessToken || refreshRes?.accessToken;
          const newRefresh = refreshRes?.data?.refreshToken || refreshRes?.refreshToken;
          if (newAccess) {
            localStorage.setItem("accessToken", newAccess);
            if (newRefresh) localStorage.setItem("refreshToken", newRefresh);
            originalRequest.headers.Authorization = `Bearer ${newAccess}`;
            return instance(originalRequest);
          }
        }
      } catch (err) {
        console.error("Token refresh failed:", err);
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
      }
    }

    setTimeout(() => {
      document.body.classList.remove("loading-indicator");
    }, 2000);

    toast.error(getErrorMessage(error));

    return Promise.reject(error);
  },
);

export default instance;
