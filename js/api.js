// =============================================
// api.js - HTTP Client & API Layer for EventFlow
// =============================================

const BASE_URL = 'https://eventflow-production-0143.up.railway.app';

// ---- Token & User Management ----
const Auth = {
  getToken: () => localStorage.getItem('token'),
  setToken: (token) => localStorage.setItem('token', token),
  removeToken: () => localStorage.removeItem('token'),

  getUser: () => {
    try {
      const u = localStorage.getItem('currentUser');
      return u ? JSON.parse(u) : null;
    } catch { return null; }
  },
  setUser: (user) => localStorage.setItem('currentUser', JSON.stringify(user)),
  removeUser: () => localStorage.removeItem('currentUser'),

  isLoggedIn: () => !!localStorage.getItem('token'),

  getRole: () => {
    const user = Auth.getUser();
    return user ? user.rol : null;
  },

  logout: () => {
    Auth.removeToken();
    Auth.removeUser();
    localStorage.removeItem('cart');
    window.location.href = '../html/login.html';
  },

  decodeToken: (token) => {
    try {
      const payload = token.split('.')[1];
      return JSON.parse(atob(payload));
    } catch { return null; }
  },

  isTokenExpired: () => {
    const token = Auth.getToken();
    if (!token) return true;
    const payload = Auth.decodeToken(token);
    if (!payload || !payload.exp) return false; // If no exp, assume valid
    return Date.now() >= payload.exp * 1000;
  },

  checkSession: () => {
    if (!Auth.isLoggedIn() || Auth.isTokenExpired()) {
      Auth.logout();
      return false;
    }
    return true;
  },

  requireRole: (role) => {
    if (!Auth.checkSession()) return false;
    if (role && Auth.getRole() !== role) {
      window.location.href = '../html/login.html';
      return false;
    }
    return true;
  }
};

// ---- Core HTTP Client ----
async function request(method, path, body = null, requireAuth = true) {
  const headers = { 'Content-Type': 'application/json' };

  if (requireAuth) {
    const token = Auth.getToken();
    if (!token) { Auth.logout(); return; }
    headers['Authorization'] = `Bearer ${token}`;
  }

  const options = { method, headers };
  if (body !== null) options.body = JSON.stringify(body);

  try {
    const res = await fetch(`${BASE_URL}${path}`, options);

    if (res.status === 401) { Auth.logout(); return; }

    // No-content responses
    if (res.status === 204 || res.status === 200 && res.headers.get('content-length') === '0') {
      return { ok: true };
    }

    let data;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      data = await res.text();
    }

    if (!res.ok) {
      const msg = (data && (data.message || data.error || data)) || `Error ${res.status}`;
      throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
    }

    return data;
  } catch (err) {
    if (err.name === 'TypeError') {
      throw new Error('No se puede conectar al servidor. Verifica que el backend esté corriendo en http://localhost:8080');
    }
    throw err;
  }
}

// ---- API Modules ----
const API = {
  auth: {
    login: (correo, clave) =>
      request('POST', '/api/auth/login', { correo, clave }, false),
    register: (nombres, apellidos, cedula, correo, clave) =>
      request('POST', '/api/auth/registro', { nombres, apellidos, cedula, correo, clave }, false),
    registerAdmin: (nombres, apellidos, cedula, correo, clave) =>
      request('POST', '/api/auth/registro-admin', { nombres, apellidos, cedula, correo, clave }, false),
    delete: (correo) =>
      request('DELETE', `/api/auth/${encodeURIComponent(correo)}`),
  },

  eventos: {
    getAll: () => request('GET', '/api/eventos'),
    getById: (id) => request('GET', `/api/eventos/${id}`),
    create: (data) => request('POST', '/api/eventos', data),
    update: (id, data) => request('PUT', `/api/eventos/${id}`, data),
    delete: (id) => request('DELETE', `/api/eventos/${id}`),
  },

  tipoBoletos: {
    getAll: () => request('GET', '/api/tipoboletos'),
    getById: (id) => request('GET', `/api/tipoboletos/${id}`),
    create: (data) => request('POST', '/api/tipoboletos', data),
    update: (id, data) => request('PUT', `/api/tipoboletos/${id}`, data),
    delete: (id) => request('DELETE', `/api/tipoboletos/${id}`),
  },

  compras: {
    getAll: () => request('GET', '/api/compras'),
    getById: (id) => request('GET', `/api/compras/${id}`),
    create: (data) => request('POST', '/api/compras', data),
    update: (id, data) => request('PUT', `/api/compras/${id}`, data),
    delete: (id) => request('DELETE', `/api/compras/${id}`),
  }
};

// ---- Cart Management ----
const Cart = {
  get: () => { try { return JSON.parse(localStorage.getItem('cart')) || []; } catch { return []; } },
  save: (items) => localStorage.setItem('cart', JSON.stringify(items)),
  clear: () => localStorage.removeItem('cart'),

  add: (tipoBoleto, cantidad, eventoNombre) => {
    let items = Cart.get();
    const idx = items.findIndex(i => i.tipoBoletoId === tipoBoleto.id);
    if (idx > -1) {
      items[idx].cantidad = Math.min(items[idx].cantidad + cantidad, tipoBoleto.boletosDisponibles);
    } else {
      items.push({
        tipoBoletoId: tipoBoleto.id,
        nombreTipo: tipoBoleto.nombreTipo,
        precio: tipoBoleto.precio,
        cantidad,
        boletosDisponibles: tipoBoleto.boletosDisponibles,
        eventoNombre
      });
    }
    Cart.save(items);
    return items;
  },

  remove: (tipoBoletoId) => {
    const items = Cart.get().filter(i => i.tipoBoletoId !== tipoBoletoId);
    Cart.save(items);
    return items;
  },

  getTotal: () => Cart.get().reduce((s, i) => s + i.precio * i.cantidad, 0),
  count: () => Cart.get().reduce((s, i) => s + i.cantidad, 0)
};

window.Auth = Auth;
window.API = API;
window.Cart = Cart;
