const API_BASE = import.meta.env.VITE_API_BASE || '/api';

export const ADMIN_ROLES = ['realm-admin', 'real-admin', 'admin'];

export const apiUrl = (path) => {
  const base = API_BASE.endsWith('/') ? API_BASE.slice(0, -1) : API_BASE;
  return `${base}${path}`;
};

export const authFetch = async (path, token, options = {}) => {
  if (!token) {
    throw new Error('You need to sign in first.');
  }

  const response = await fetch(apiUrl(path), {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed: ${response.status}`);
  }

  return response.json();
};
