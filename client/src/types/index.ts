export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: 'user' | 'admin';
}

export interface Product {
  id: number;
  name: string;
  category: string;
  subcategory?: string;
  price: number;
  mrp: number;
  brand: string;
  description?: string;
  tags?: string[];
  rating: number;
  reviews: number;
  stock: number;
  sold: number;
  featured: boolean;
  is_new: boolean;
  active: boolean;
  image?: string;
  images?: string[];
  sizes?: string[];
  created_at?: string;
}

export interface CartItem {
  id: number;
  product_id: number;
  size: string;
  qty: number;
  name: string;
  price: number;
  mrp: number;
  image?: string;
  stock?: number;
}

export interface Address {
  id?: number;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  is_default?: boolean;
}

export interface OrderItem {
  productId: number;
  name: string;
  image?: string;
  price: number;
  size: string;
  qty: number;
}

export interface Order {
  id: string;
  user_id?: number;
  subtotal: number;
  discount: number;
  delivery_charge: number;
  total: number;
  coupon_code?: string;
  coupon_discount?: number;
  status: 'processing' | 'shipped' | 'delivered' | 'cancelled';
  payment_method: string;
  payment_id?: string;
  addr_name: string;
  addr_phone: string;
  addr_line1: string;
  addr_line2?: string;
  addr_city: string;
  addr_state: string;
  addr_pincode: string;
  items: OrderItem[];
  created_at: string;
  shipped_at?: string;
  delivered_at?: string;
  cancelled_at?: string;
  user_name?: string;
  user_email?: string;
}

export interface Coupon {
  id?: number;
  code: string;
  type: 'percent' | 'flat';
  value: number;
  min_order?: number;
  max_discount?: number;
  usage_limit?: number;
  used_count?: number;
  description?: string;
  active?: boolean;
  expires?: string;
  discount?: number; // computed discount amount for a specific order
}

export interface ApiResponse<T = any> {
  ok: boolean;
  data?: T;
  message?: string;
}

export interface DashboardStats {
  totalOrders: number;
  totalRevenue: number;
  totalUsers: number;
  totalProducts: number;
}

export interface DashboardData {
  stats: DashboardStats;
  revenueChart: { date: string; revenue: number }[];
  topProducts: { id: number; name: string; price: number; sold: number; stock: number }[];
  recentOrders: Order[];
  categoryRevenue: { category: string; revenue: number }[];
}

export type ToastType = 'success' | 'error' | 'info';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}
