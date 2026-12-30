import { Capacitor } from '@capacitor/core';

export const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const isApp = Capacitor.isNativePlatform();

export const store = {
  get(k, fallback = null) { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } },
  set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage is full or blocked */ } },
};

export class RequestError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

/** status 0 means the server could not be reached. Render's free server needs about a minute to wake up. */
export async function api(path, { method = 'GET', body, form, tokenKey = 'crave_token', timeout = 75000, keepalive } = {}) {
  const token = store.get(tokenKey), headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const abort = new AbortController(), timer = setTimeout(() => abort.abort(), timeout);
  let res, data;
  try {
    res = await fetch(`${API}/api${path}`, { method, headers, body: form || (body && JSON.stringify(body)), signal: abort.signal, keepalive });
    data = await res.json();
  } catch {
    throw new RequestError('Could not reach our server. Check your internet and try again.', 0);
  } finally { clearTimeout(timer); }
  if (!res.ok) throw new RequestError(data?.error || 'Something went wrong', res.status);
  return data;
}

export const img = (src) => (!src ? '/icon-512.png' : src.startsWith('/api/') ? API + src : src);
export const rs = (n) => `Rs ${Number(n || 0).toLocaleString('en-US')}`;
export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
export function waNumber(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  return d.startsWith('0') ? `92${d.slice(1)}` : d;
}
export const waLink = (number, text) => `https://wa.me/${waNumber(number)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
export const safeLink = (l) => (/^(https?:\/\/|\/(?!\/)|tel:|mailto:)/i.test(l || '') ? l : '');
