const API_BASE = (import.meta.env.VITE_API_BASE || '') + '/api';

async function request(path, options = {}) {
  const token = localStorage.getItem('auth_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  health: () => request('/health'),
  signup: (payload) => request('/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),

  getTemplates: () => request('/templates'),
  applyTemplate: (slug, payload) =>
    request(`/templates/${encodeURIComponent(slug)}/apply`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateFreeDay: (free_day) =>
    request('/user/free-day', { method: 'PUT', body: JSON.stringify({ free_day }) }),

  getTimetable: (weekStart) =>
    request(`/timetable${weekStart ? `?week_start=${encodeURIComponent(weekStart)}` : ''}`),
  createTasks: (payload) =>
    request('/timetable/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  updateTask: (id, payload) =>
    request(`/timetable/tasks/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  toggleTask: (id) =>
    request(`/timetable/tasks/${id}/toggle`, { method: 'PATCH' }),
  deleteTask: (id) =>
    request(`/timetable/tasks/${id}`, { method: 'DELETE' }),

  endDay: (payload) =>
    request('/timetable/end-day', { method: 'POST', body: JSON.stringify(payload) }),
  rescheduleTask: (payload) =>
    request('/timetable/reschedule', { method: 'POST', body: JSON.stringify(payload) }),
  autoReschedulePending: (payload) =>
    request('/timetable/auto-reschedule-pending', { method: 'POST', body: JSON.stringify(payload) }),
  weeklyRefresh: (payload) =>
    request('/timetable/weekly-refresh', { method: 'POST', body: JSON.stringify(payload) }),

  getMonthlyAnalytics: () => request('/analytics/monthly'),
};
