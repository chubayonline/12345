import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
};

export const tasksAPI = {
  getAll: () => api.get('/tasks'),
  getOne: (id) => api.get(`/tasks/${id}`),
  create: (data) => api.post('/tasks', data),
  update: (id, data) => api.put(`/tasks/${id}`, data),
  getMessages: (id) => api.get(`/tasks/${id}/messages`),
  sendMessage: (id, content) => api.post(`/tasks/${id}/messages`, { content }),
  getStaff: () => api.get('/tasks/meta/staff'),
};

export const documentsAPI = {
  getByTask: (taskId) => api.get(`/documents/task/${taskId}`),
  upload: (taskId, formData) => api.post(`/documents/task/${taskId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  download: (id) => api.get(`/documents/${id}/download`, { responseType: 'blob' }),
  delete: (id) => api.delete(`/documents/${id}`),
};

export const estimatesAPI = {
  getByTask: (taskId) => api.get(`/estimates/task/${taskId}`),
  create: (taskId, data) => api.post(`/estimates/task/${taskId}`, data),
  respond: (taskId, action, comment) =>
    api.patch(`/estimates/task/${taskId}/respond`, { action, comment }),
};

export const appointmentsAPI = {
  getSlots: (date) => api.get('/appointments/slots', { params: { date } }),
  getAll: () => api.get('/appointments'),
  book: (data) => api.post('/appointments', data),
  update: (id, data) => api.patch(`/appointments/${id}`, data),
  generateSlots: (data) => api.post('/appointments/slots/generate', data),
};

export default api;
