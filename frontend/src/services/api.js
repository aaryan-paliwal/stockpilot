import axios from 'axios';

const API_BASE_URL = '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Decode JWT payload (base64) without a library
const getEmailFromToken = (token) => {
  try {
    const payload = token.split('.')[1];
    const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return decoded.sub || decoded.email || '';
  } catch {
    return '';
  }
};

// Request Interceptor — attaches JWT token and correlation UUID
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('stockiq_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Random UUID correlation ID to avoid PII email leakage in network access logs
    const correlationId = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : 'req_' + Math.random().toString(36).substring(2, 12);
    config.headers['X-Correlation-Id'] = correlationId;
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor — extract error messages from backend
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error?.response?.data;
    const message =
      data?.message ||
      data?.title ||
      data ||
      error?.message ||
      'An unexpected error occurred';
    return Promise.reject(new Error(typeof message === 'string' ? message : JSON.stringify(message)));
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (credentials) => api.post('/auth/login', credentials),
  getCurrentUser: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/me', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  loginWithGoogle: (idToken) => api.post('/auth/oauth/google', { idToken }),
  loginWithGithub: (code) => api.post('/auth/oauth/github', { code }),
};

// Dashboard API
export const dashboardAPI = {
  getSummary: () => api.get('/dashboard/summary'),
  getCategoryDistribution: () => api.get('/dashboard/categories'),
};

// Category API
export const categoryAPI = {
  getAll: (params) => api.get('/categories', { params }),
  getById: (id) => api.get(`/categories/${id}`),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`),
};

// Product API
export const productAPI = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id) => api.get(`/products/${id}`),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
};

// Supplier API
export const supplierAPI = {
  getAll: (params) => api.get('/suppliers', { params }),
  getById: (id) => api.get(`/suppliers/${id}`),
  create: (data) => api.post('/suppliers', data),
  update: (id, data) => api.put(`/suppliers/${id}`, data),
  delete: (id) => api.delete(`/suppliers/${id}`),
  getStatuses: () => api.get('/suppliers/statuses'),
};

// Stock API
export const stockAPI = {
  logMovement: (data) => api.post('/stock/move', data),
  getHistory: () => api.get('/stock/history'),
  getLowStockAlerts: () => api.get('/stock/alerts'),
};

// Notification API
export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  create: (data) => api.post('/notifications', data),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
};

// Audit Trail API
export const auditTrailAPI = {
  getAll: (params) => api.get('/audit-trail', { params }),
};

// Report API
export const reportAPI = {
  getInventoryReport: () => api.get('/reports/inventory'),
  exportInventoryReport: (format) => api.get('/reports/inventory/export', { params: { format }, responseType: 'blob' }),
  getLowStockReport: () => api.get('/reports/low-stock'),
  exportLowStockReport: (format) => api.get('/reports/low-stock/export', { params: { format }, responseType: 'blob' }),
  getSupplierReport: () => api.get('/reports/supplier'),
  exportSupplierReport: (format) => api.get('/reports/supplier/export', { params: { format }, responseType: 'blob' }),
};

// Warehouse API
export const warehouseAPI = {
  getAll: () => api.get('/warehouses'),
  getById: (id) => api.get(`/warehouses/${id}`),
  create: (data) => api.post('/warehouses', data),
  update: (id, data) => api.put(`/warehouses/${id}`, data),
  delete: (id) => api.delete(`/warehouses/${id}`),
  getInventory: (id) => api.get(`/warehouses/${id}/inventory`),
};

// Warehouse Transfer API
export const transferAPI = {
  getAll: () => api.get('/transfers'),
  getById: (id) => api.get(`/transfers/${id}`),
  initiate: (data) => api.post('/transfers', data),
  approve: (id) => api.post(`/transfers/${id}/approve`),
  complete: (id) => api.post(`/transfers/${id}/complete`),
  cancel: (id) => api.post(`/transfers/${id}/cancel`),
};

// Purchase Order & Goods Receiving API (Phase 4)
export const purchaseOrderAPI = {
  getAll: (params) => api.get('/orders/purchase', { params }),
  getById: (id) => api.get(`/orders/purchase/${id}`),
  create: (data) => api.post('/orders/purchase', data),
  issue: (id) => api.post(`/orders/purchase/${id}/issue`),
  cancel: (id, reason) => api.post(`/orders/purchase/${id}/cancel`, null, { params: { reason } }),
  receive: (id, data) => api.post(`/orders/purchase/${id}/receive`, data),
  getReceipts: (id) => api.get(`/orders/purchase/${id}/receipts`),
};

// Product Batch & FEFO API (Phase 3)
export const batchAPI = {
  create: (data) => api.post('/batches', data),
  getByProduct: (productId) => api.get(`/batches/product/${productId}`),
  getExpiring: (days = 30) => api.get('/batches/expiring', { params: { days } }),
  getFefoRecommendations: (warehouseId, productId) =>
    api.get(`/batches/warehouse/${warehouseId}/product/${productId}/fefo`),
};

// Sales Order & Available-to-Promise (ATP) API (Phase 4 Part B)
export const salesOrderAPI = {
  getAll: (params) => api.get('/orders/sales', { params }),
  getById: (id) => api.get(`/orders/sales/${id}`),
  create: (data) => api.post('/orders/sales', data),
  confirm: (id) => api.post(`/orders/sales/${id}/confirm`),
  cancel: (id, reason) => api.post(`/orders/sales/${id}/cancel`, null, { params: { reason } }),
  fulfill: (id, data) => api.post(`/orders/sales/${id}/fulfill`, data),
  getShipments: (id) => api.get(`/orders/sales/${id}/shipments`),
  checkAtp: (warehouseId, productId) => api.get('/orders/sales/atp', { params: { warehouseId, productId } }),
};

export default api;