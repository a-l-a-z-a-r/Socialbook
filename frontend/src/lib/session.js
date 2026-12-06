import { apiUrl } from './api';

// All Keycloak communication happens on the backend (/api/login, /api/login/refresh,
// /api/login/logout). The browser only ever holds the issued tokens.
const STORAGE_KEY = 'socialbook.session';
const REFRESH_MARGIN_MS = 60_000;

const decodePayload = (token) => {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
};

const toSession = (tokens) => {
  const now = Date.now();
  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token || '',
    expiresAt: now + (tokens.expires_in ? tokens.expires_in * 1000 : 5 * 60_000),
    refreshExpiresAt: tokens.refresh_expires_in ? now + tokens.refresh_expires_in * 1000 : 0,
  };
};

export const loadSession = () => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (!session?.accessToken) return null;
    const refreshExpired = session.refreshExpiresAt && session.refreshExpiresAt < Date.now();
    if (refreshExpired && session.expiresAt < Date.now()) return null;
    return session;
  } catch {
    return null;
  }
};

export const saveSession = (session) => {
  if (session) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else sessionStorage.removeItem(STORAGE_KEY);
};

export const profileFromToken = (token) => {
  const payload = decodePayload(token);
  if (!payload) return null;
  return {
    username: payload.preferred_username || payload.sub,
    email: payload.email || '',
    firstName: payload.given_name || '',
    lastName: payload.family_name || '',
  };
};

export const getTokenRoles = (token) => {
  const payload = decodePayload(token);
  if (!payload) return [];
  const realmRoles = payload.realm_access?.roles || [];
  const resourceRoles = Object.values(payload.resource_access || {}).flatMap((entry) => entry?.roles || []);
  return Array.from(new Set([...realmRoles, ...resourceRoles]));
};

const postJson = async (path, body) => {
  const response = await fetch(apiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    const raw = data?.error || data?.message || text;
    let message = typeof raw === 'string' ? raw : '';
    try {
      const nested = JSON.parse(message);
      message = nested.error_description || nested.error || message;
    } catch {
      // not JSON, keep as is
    }
    const error = new Error(message || `Request failed: ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
};

export const login = async (username, password) => {
  try {
    const tokens = await postJson('/login', { username, password });
    if (!tokens?.access_token) throw new Error('Login failed: no token returned.');
    return toSession(tokens);
  } catch (err) {
    if (err.status === 401 || /invalid.*credentials/i.test(err.message)) {
      throw new Error('Incorrect username or password.');
    }
    throw err;
  }
};

export const refresh = async (session) => {
  if (!session?.refreshToken) throw new Error('Session expired.');
  const tokens = await postJson('/login/refresh', { refresh_token: session.refreshToken });
  if (!tokens?.access_token) throw new Error('Session expired.');
  return toSession(tokens);
};

export const logout = async (session) => {
  if (!session?.refreshToken) return;
  try {
    await postJson('/login/logout', { refresh_token: session.refreshToken });
  } catch {
    // Best effort: tokens are cleared locally regardless.
  }
};

export const needsRefresh = (session) => Boolean(session) && session.expiresAt - Date.now() < REFRESH_MARGIN_MS;
