// Centralized API Configuration & Client for Nexus FMS Frontend
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://nexusfmsbackend-production.up.railway.app/api/v1';
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '');


export const apiClient = {
  async request(endpoint, options = {}) {
    const token = localStorage.getItem('nexus_token');

    const headers = {
      ...(options.headers || {}),
    };

    // If sending JSON data (and not FormData)
    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers,
    };

    if (options.body && !(options.body instanceof FormData) && typeof options.body === 'object') {
      config.body = JSON.stringify(options.body);
    }

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
      
      const text = await response.text();
      let data = null;
      try {
        data = text ? JSON.parse(text) : {};
      } catch (parseErr) {
        data = { message: text || `HTTP ${response.status}: ${response.statusText}` };
      }

      if (!response.ok) {
        const apiError = new Error(data?.message || `Request failed with status ${response.status}`);
        apiError.status = response.status;
        apiError.data = data;
        apiError.response = { status: response.status, data };
        throw apiError;
      }

      return data;
    } catch (err) {
      console.warn(`[API Client Warning] ${endpoint}: ${err.message}`);
      throw err;
    }
  },

  get(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'GET' });
  },

  post(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'POST', body });
  },

  put(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'PUT', body });
  },

  delete(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'DELETE' });
  },
};
