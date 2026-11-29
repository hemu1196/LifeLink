import axios from 'axios';

// Support both VITE_API_URL and VITE_API_BASE_URL environment variables
let rawBase = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL;

if (!rawBase) {
  // If deployed in a production browser environment outside localhost, default to the live Render backend
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    rawBase = 'https://lifelink-62ms.onrender.com';
  } else {
    rawBase = 'http://localhost:8000';
  }
}

// Clean and normalize API Base URL
rawBase = rawBase.trim().replace(/\/+$/, '');
// Strip trailing /api if present so endpoints with /api/ prefix are never duplicated
if (rawBase.endsWith('/api')) {
  rawBase = rawBase.slice(0, -4).replace(/\/+$/, '');
}
if (!rawBase.startsWith('http://') && !rawBase.startsWith('https://')) {
  rawBase = `https://${rawBase}`;
}
export const API_BASE_URL = rawBase;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT Bearer Token if available & prevent duplicate /api
api.interceptors.request.use(
  (config) => {
    // Defense-in-depth: normalize any duplicated /api/api in request URL
    if (config.url && config.url.startsWith('/api/api/')) {
      config.url = config.url.replace(/^\/api\/api\//, '/api/');
    }
    const token = localStorage.getItem('lifelink_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle expired tokens gracefully
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('lifelink_token');
      localStorage.removeItem('lifelink_user');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register' && window.location.pathname !== '/') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (data) => api.post('/api/auth/login', data),
  register: (data) => api.post('/api/auth/register', data),
  getMe: () => api.get('/api/auth/me'),
  resetPassword: (data) => api.post('/api/auth/reset-password', data),
};

export const emergencyBoardAPI = {
  getBoard: (params = {}) => {
    const cleanParams = typeof params === 'string' ? { priority: params } : params;
    return api.get('/api/emergency-board', { params: cleanParams });
  },
  getMapMarkers: (category = 'ALL') => api.get('/api/emergency-board/map-markers', { params: { category } }),
};

export const donorAPI = {
  getProfile: () => api.get('/api/donor/profile'),
  updateProfile: (data) => api.put('/api/donor/profile', data),
  respond: (requestId) => api.post(`/api/donor/respond/${requestId}`),
  getResponses: () => api.get('/api/donor/responses'),
  getDonations: () => api.get('/api/donor/donations'),
  getEligibility: (componentType = 'WHOLE_BLOOD') => api.get('/api/donor/eligibility', { params: { component_type: componentType } }),
  getCompatibleRequests: () => api.get('/api/donor/compatible-requests'),
};

export const hospitalAPI = {
  getDashboard: () => api.get('/api/hospital/dashboard'),
  createRequest: (data) => api.post('/api/hospital/requests', data),
  getRequests: () => api.get('/api/hospital/requests'),
  updateRequestStatus: (id, status) => api.put(`/api/hospital/requests/${id}/status`, null, { params: { status_str: status } }),
  getDonorResponses: () => api.get('/api/hospital/responses'),
  updateResponseStatus: (id, status) => api.put(`/api/hospital/responses/${id}/status`, { status }),
};

export const bloodBankAPI = {
  getSummary: () => api.get('/api/blood-bank/summary'),
  getInventory: () => api.get('/api/blood-bank/inventory'),
  addInventory: (data) => api.post('/api/blood-bank/add', data),
  reserveInventory: (data) => api.post('/api/blood-bank/reserve', data),
  releaseReservation: (id) => api.post(`/api/blood-bank/reservations/${id}/release`),
  fulfillReservation: (id) => api.post(`/api/blood-bank/reservations/${id}/fulfill`),
  getReservations: () => api.get('/api/blood-bank/reservations'),
};

export const adminAPI = {
  getStats: () => api.get('/api/admin/stats'),
  getHospitals: () => api.get('/api/admin/hospitals'),
  verifyHospital: (id, status, rejectionReason = '') =>
    api.put(`/api/admin/hospitals/${id}/verify`, { status, rejection_reason: rejectionReason }, { params: { status_str: status } }),
  getDonors: () => api.get('/api/admin/donors'),
  getBloodBanks: () => api.get('/api/admin/blood-banks'),
  verifyBloodBank: (id, status, rejectionReason = '') =>
    api.put(`/api/admin/blood-banks/${id}/verify`, { status, rejection_reason: rejectionReason }, { params: { status_str: status } }),
  getRequests: () => api.get('/api/admin/requests'),
  getAuditLogs: (limit = 50, offset = 0) => api.get('/api/admin/audit-logs', { params: { limit, offset } }),
};

export const matchingAPI = {
  findDonors: (bloodGroup, city, area, componentType = 'WHOLE_BLOOD', urgency = 'NORMAL') =>
    api.get('/api/matching/find-donors', { params: { blood_group: bloodGroup, city, area, component_type: componentType, urgency } }),
  checkStock: (bloodGroup, componentType = 'WHOLE_BLOOD') =>
    api.get('/api/matching/stock-check', { params: { blood_group: bloodGroup, component_type: componentType } }),
};

export const analyticsAPI = {
  getSummary: () => api.get('/api/analytics/summary'),
};

export const notificationsAPI = {
  getNotifications: () => api.get('/api/notifications'),
  markAsRead: (id) => api.put(`/api/notifications/${id}/read`),
  markAllAsRead: () => api.put('/api/notifications/read-all'),
};

export default api;
