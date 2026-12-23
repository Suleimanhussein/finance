import axios from "axios";
import { API_BASE_URL } from "../utils/formatters";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("finpulse_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const reqUrl = error.config?.url || "";
    const isAuthRequest =
      reqUrl.includes("/auth/login") || reqUrl.includes("/auth/register");

    if (status === 401 && !isAuthRequest) {
      localStorage.removeItem("finpulse_token");
      window.dispatchEvent(new Event("finpulse:unauthorized"));
    }
    return Promise.reject(error);
  },
);

export const extractErrorMessage = (error, fallback = "Something went wrong") => {
  const data = error?.response?.data;
  if (data?.errors && Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message).join(". ");
  }
  return data?.message || error?.message || fallback;
};

export const authApi = {
  register: (payload) => api.post("/auth/register", payload).then((r) => r.data),
  login: (payload) => api.post("/auth/login", payload).then((r) => r.data),
  getProfile: () => api.get("/auth/profile").then((r) => r.data),
  updateProfile: (payload) => api.put("/auth/profile", payload).then((r) => r.data),
  changePassword: (payload) => api.put("/auth/password", payload).then((r) => r.data),
};

export const transactionApi = {
  list: (params) => api.get("/transactions", { params }).then((r) => r.data),
  getById: (id) => api.get(`/transactions/${id}`).then((r) => r.data),
  create: (payload) => api.post("/transactions", payload).then((r) => r.data),
  update: (id, payload) => api.put(`/transactions/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/transactions/${id}`).then((r) => r.data),
  monthlySummary: (year, month) =>
    api.get("/transactions/monthly-summary", { params: { year, month } }).then((r) => r.data),
  analytics: (params) =>
    api.get("/transactions/analytics", { params }).then((r) => r.data),
  exportCsv: (params) =>
    api
      .get("/transactions/export", { params, responseType: "blob" })
      .then((r) => r.data),
};

export const categoryApi = {
  list: () => api.get("/categories").then((r) => r.data),
  details: () => api.get("/categories/details").then((r) => r.data),
  create: (payload) => api.post("/categories", payload).then((r) => r.data),
  remove: (id) => api.delete(`/categories/${id}`).then((r) => r.data),
};

export const budgetApi = {
  list: (year, month) =>
    api.get("/budgets", { params: { year, month } }).then((r) => r.data),
  upsert: (payload) => api.post("/budgets", payload).then((r) => r.data),
  remove: (id) => api.delete(`/budgets/${id}`).then((r) => r.data),
};

export const uploadApi = {
  uploadProfilePicture: (file) => {
    const formData = new FormData();
    formData.append("image", file);
    return api
      .post("/upload/profile-picture", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  removeProfilePicture: () =>
    api.delete("/upload/profile-picture").then((r) => r.data),
};

export const adminApi = {
  overview: () => api.get("/admin/overview").then((r) => r.data),
  users: () => api.get("/admin/users").then((r) => r.data),
  updateRole: (id, role) =>
    api.patch(`/admin/users/${id}/role`, { role }).then((r) => r.data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`).then((r) => r.data),
};

export default api;

