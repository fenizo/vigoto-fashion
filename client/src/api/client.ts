import axios from 'axios';
import type {
  ApiResponse, User, Product, CartItem, Address, Order, Coupon, DashboardData
} from '../types';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Auth interceptor — attach JWT
api.interceptors.request.use(config => {
  const token = localStorage.getItem('vgt_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor — auto-logout on 401
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('vgt_token');
      localStorage.removeItem('vgt_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { name: string; email: string; password: string; phone?: string }) =>
    api.post<ApiResponse<{ token: string; user: User }>>('/auth/register', data),

  login: (email: string, password: string) =>
    api.post<ApiResponse<{ token: string; user: User }>>('/auth/login', { email, password }),

  googleAuth: (accessToken: string) =>
    api.post<ApiResponse<{ token: string; user: User }>>('/auth/google', { accessToken }),

  me: () => api.get<ApiResponse<User>>('/auth/me'),
};

// ── Products ──────────────────────────────────────────────────────────────────
export const productsApi = {
  getAll: (params?: {
    cat?: string; sub?: string; featured?: boolean;
    is_new?: boolean; q?: string; sort?: string;
  }) => api.get<ApiResponse<Product[]>>('/products', { params }),

  getFeatured: () => api.get<ApiResponse<Product[]>>('/products/featured'),

  getById: (id: number) => api.get<ApiResponse<Product>>(`/products/${id}`),
};

// ── Cart ──────────────────────────────────────────────────────────────────────
export const cartApi = {
  get: () => api.get<ApiResponse<CartItem[]>>('/cart'),

  add: (productId: number, size: string, qty = 1) =>
    api.post<ApiResponse>('/cart', { productId, size, qty }),

  updateQty: (itemId: number, qty: number) =>
    api.put<ApiResponse>(`/cart/${itemId}`, { qty }),

  remove: (itemId: number) => api.delete<ApiResponse>(`/cart/${itemId}`),

  clear: () => api.delete<ApiResponse>('/cart'),
};

// ── Wishlist ──────────────────────────────────────────────────────────────────
export const wishlistApi = {
  get: () => api.get<ApiResponse<number[]>>('/wishlist'),

  toggle: (productId: number) =>
    api.post<ApiResponse<{ added: boolean }>>(`/wishlist/${productId}`),
};

// ── Orders ────────────────────────────────────────────────────────────────────
export const ordersApi = {
  getAll: () => api.get<ApiResponse<Order[]>>('/orders'),

  getById: (id: string) => api.get<ApiResponse<Order>>(`/orders/${id}`),

  create: (data: {
    items: { productId: number; name: string; image?: string; price: number; size: string; qty: number }[];
    address: Address;
    coupon?: { code: string; discount: number };
    subtotal: number;
    discount: number;
    delivery: number;
    total: number;
    paymentMethod: string;
    paymentId?: string;
  }) => api.post<ApiResponse<{ id: string }>>('/orders', data),
};

// ── Coupons ───────────────────────────────────────────────────────────────────
export const couponsApi = {
  validate: (code: string, subtotal: number) =>
    api.post<ApiResponse<Coupon>>('/coupons/validate', { code, subtotal }),
};

// ── Addresses ─────────────────────────────────────────────────────────────────
export const addressesApi = {
  getAll: () => api.get<ApiResponse<Address[]>>('/addresses'),

  create: (data: Omit<Address, 'id'>) =>
    api.post<ApiResponse<{ id: number }>>('/addresses', data),

  update: (id: number, data: Partial<Address>) =>
    api.put<ApiResponse>(`/addresses/${id}`, data),

  delete: (id: number) => api.delete<ApiResponse>(`/addresses/${id}`),
};

// ── Admin ─────────────────────────────────────────────────────────────────────
export const adminApi = {
  getDashboard: () => api.get<ApiResponse<DashboardData>>('/admin/dashboard'),

  // Products
  getProducts: () => api.get<ApiResponse<Product[]>>('/admin/products'),
  createProduct: (data: Partial<Product> & { images?: string[]; sizes?: string[] }) =>
    api.post<ApiResponse<{ id: number }>>('/admin/products', data),
  updateProduct: (id: number, data: Partial<Product> & { images?: string[]; sizes?: string[] }) =>
    api.put<ApiResponse>(`/admin/products/${id}`, data),
  deleteProduct: (id: number) => api.delete<ApiResponse>(`/admin/products/${id}`),

  // Orders
  getOrders: (status?: string) =>
    api.get<ApiResponse<Order[]>>('/admin/orders', { params: { status } }),
  updateOrderStatus: (id: string, status: string) =>
    api.put<ApiResponse>(`/admin/orders/${id}/status`, { status }),

  // Coupons
  getCoupons: () => api.get<ApiResponse<Coupon[]>>('/admin/coupons'),
  createCoupon: (data: Omit<Coupon, 'id' | 'used_count'>) =>
    api.post<ApiResponse>('/admin/coupons', data),
  updateCoupon: (id: number, data: Partial<Coupon>) =>
    api.put<ApiResponse>(`/admin/coupons/${id}`, data),
  deleteCoupon: (id: number) => api.delete<ApiResponse>(`/admin/coupons/${id}`),

  // Users
  getUsers: () => api.get<ApiResponse<any[]>>('/admin/users'),
};

export default api;

// ── File Upload ───────────────────────────────────────────────────────────────
export const uploadApi = {
  uploadFile: async (file: File): Promise<{ url: string; type: 'image' | 'video' }> => {
    const form = new FormData();
    form.append('file', file);
    const res = await api.post('/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return res.data.data;
  },
};
