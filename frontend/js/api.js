const API_URL = 'http://localhost:5000/api/v1';

class ApiService {
  constructor() {
    this.accessToken = localStorage.getItem('accessToken');
    this.refreshToken = localStorage.getItem('refreshToken');
    this.user = JSON.parse(localStorage.getItem('user') || 'null');
  }

  setTokens(access, refresh, user) {
    this.accessToken = access;
    this.refreshToken = refresh;
    this.user = user;
    localStorage.setItem('accessToken', access);
    localStorage.setItem('refreshToken', refresh);
    localStorage.setItem('user', JSON.stringify(user));
  }

  clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
    this.user = null;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  }

  async fetch(endpoint, options = {}) {
    if (!options.headers) {
      options.headers = { 'Content-Type': 'application/json' };
    }
    
    if (this.accessToken) {
      options.headers['Authorization'] = `Bearer ${this.accessToken}`;
    }

    try {
      let res = await fetch(`${API_URL}${endpoint}`, options);
      
      // Token expired, attempt refresh
      if (res.status === 401 && this.refreshToken && !endpoint.includes('/auth/login')) {
        const refreshed = await this.doRefresh();
        if (refreshed) {
          options.headers['Authorization'] = `Bearer ${this.accessToken}`;
          res = await fetch(`${API_URL}${endpoint}`, options);
        } else {
          this.clearTokens();
          if (!window.location.pathname.endsWith('index.html')) {
            window.location.href = 'index.html';
          }
          throw new Error('Session expired. Please login again.');
        }
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'API request failed');
      }
      return data;
    } catch (err) {
      throw err;
    }
  }

  async doRefresh() {
    try {
      const res = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: this.refreshToken })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        this.accessToken = data.data.accessToken;
        this.refreshToken = data.data.refreshToken;
        localStorage.setItem('accessToken', this.accessToken);
        localStorage.setItem('refreshToken', this.refreshToken);
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  }

  // --- Auth API ---
  async login(email, password) {
    const res = await this.fetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    this.setTokens(res.data.accessToken, res.data.refreshToken, res.data.user);
    return res.data;
  }

  async register(name, email, password) {
    const res = await this.fetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });
    this.setTokens(res.data.accessToken, res.data.refreshToken, res.data.user);
    return res.data;
  }

  async logout() {
    try {
      await this.fetch('/auth/logout', { method: 'POST' });
    } finally {
      this.clearTokens();
      window.location.href = 'index.html';
    }
  }

  // --- Tasks API ---
  async getTasks(params) {
    const cleanParams = Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== ''));
    const qs = new URLSearchParams(cleanParams).toString();
    return this.fetch(`/tasks?${qs}`);
  }

  async createTask(taskData) {
    return this.fetch('/tasks', {
      method: 'POST',
      body: JSON.stringify(taskData)
    });
  }

  async updateTask(id, taskData) {
    return this.fetch(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(taskData)
    });
  }

  async deleteTask(id) {
    return this.fetch(`/tasks/${id}`, {
      method: 'DELETE'
    });
  }

  // --- Users API (Admin) ---
  async getUsers(params) {
    const qs = new URLSearchParams(params).toString();
    return this.fetch(`/users?${qs}`);
  }

  async updateUserRole(id, role) {
    return this.fetch(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ role })
    });
  }
}

const api = new ApiService();

// --- UI Utilities ---
function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toast.classList.remove('hidden');
  setTimeout(() => { toast.classList.add('hidden'); }, 3000);
}
