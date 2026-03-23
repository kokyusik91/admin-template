import axios from "axios";

// ── API Client ──

const client = axios.create({
  baseURL: "/api/v1",
  headers: { "Content-Type": "application/json" },
});

const STORAGE_KEYS = {
  accessToken: "admin-token",
  refreshToken: "admin-refresh",
  user: "admin-user",
};

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE_KEYS.accessToken);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem(STORAGE_KEYS.refreshToken);
      if (refreshToken) {
        try {
          const res = await client.post("/auth/refresh", { refreshToken });
          const { accessToken: newToken, refreshToken: newRefresh } =
            res.data.data;
          localStorage.setItem(STORAGE_KEYS.accessToken, newToken);
          localStorage.setItem(STORAGE_KEYS.refreshToken, newRefresh);
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return client(originalRequest);
        } catch {
          localStorage.removeItem(STORAGE_KEYS.accessToken);
          localStorage.removeItem(STORAGE_KEYS.refreshToken);
          localStorage.removeItem(STORAGE_KEYS.user);
          window.location.href = "/login";
        }
      }
    }
    if (axios.isAxiosError(error) && error.response?.data?.error) {
      const msg = error.response.data.error;
      error.message = typeof msg === "string" ? msg : JSON.stringify(msg);
    }
    return Promise.reject(error);
  }
);

export { STORAGE_KEYS };

// ── Types ──

export interface AdminUser {
  id: string;
  nickname: string;
  email: string | null;
  role: string;
  avatarUrl: string | null;
}

export interface ListResponse<T> {
  success: boolean;
  data: T[];
  meta: { page: number; limit: number; total: number };
}

export interface DetailResponse<T> {
  success: boolean;
  data: T;
}

// ── Example: Post ──

export interface Post {
  id: string;
  title: string;
  content: string;
  status: "draft" | "published";
  createdAt: string;
  updatedAt: string;
}

export interface CreatePostRequest {
  title: string;
  content: string;
  status?: "draft" | "published";
}

// ── API Methods ──

export const api = {
  // Auth
  adminLogin: (email: string, password: string) =>
    client
      .post<{
        success: boolean;
        data: { user: AdminUser; accessToken: string; refreshToken: string };
      }>("/auth/admin/login", { email, password })
      .then((r) => r.data),

  refreshToken: (refreshToken: string) =>
    client
      .post<{
        success: boolean;
        data: { accessToken: string; refreshToken: string };
      }>("/auth/refresh", { refreshToken })
      .then((r) => r.data),

  // Posts (example CRUD)
  getPosts: (params?: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) =>
    client.get<ListResponse<Post>>("/posts", { params }).then((r) => r.data),

  getPost: (id: string) =>
    client.get<DetailResponse<Post>>(`/posts/${id}`).then((r) => r.data),

  createPost: (body: CreatePostRequest) =>
    client.post<DetailResponse<Post>>("/posts", body).then((r) => r.data),

  updatePost: (id: string, body: Partial<CreatePostRequest>) =>
    client
      .patch<DetailResponse<Post>>(`/posts/${id}`, body)
      .then((r) => r.data),

  deletePost: (id: string) =>
    client
      .delete<DetailResponse<{ deleted: true }>>(`/posts/${id}`)
      .then((r) => r.data),
};
