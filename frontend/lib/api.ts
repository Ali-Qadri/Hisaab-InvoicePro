// Small typed client for the Hisaab Laravel API (Bearer-token auth).

// NEXT_PUBLIC_API_BASE_URL wins when set at build time. Otherwise: localhost uses the dev API on :8000,
// and a live site at example.com (or www./admin.example.com) calls https://api.example.com/api.
function isLocalHost(host: string) {
  return host === 'localhost' || host.endsWith('.localhost') || host === '127.0.0.1' || /^\d+\.\d+\.\d+\.\d+$/.test(host);
}
/** The site's own domain without www. or admin., e.g. example.com. */
function baseHost(host: string) {
  return host.replace(/^(www|admin)\./, '');
}
function defaultApiBase(): string {
  if (typeof window === 'undefined') return 'http://localhost:8000/api';
  const host = window.location.hostname;
  if (isLocalHost(host)) return `http://${host.endsWith('.localhost') ? 'localhost' : host}:8000/api`;
  return `https://api.${baseHost(host)}/api`;
}

/** True on the staff admin panel (admin.example.com, or admin.localhost while developing). */
export function isAdminHost(): boolean {
  return typeof window !== 'undefined' && window.location.hostname.startsWith('admin.');
}
function originFor(sub: '' | 'admin.'): string {
  const { protocol, hostname, port } = window.location;
  return `${protocol}//${sub}${baseHost(hostname)}${port ? ':' + port : ''}`;
}
/** A link to the public website / business app, from either host. */
export const siteUrl = (path = '/') => originFor('') + path;
/** A link to the admin panel, from either host. */
export const adminUrl = (path = '/') => originFor('admin.') + path;

export const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || defaultApiBase();
const TOKEN_KEY = 'hisaab_token';
const USER_KEY = 'hisaab_user';

export type Tenant = { id: string; name: string; status: string; province: string | null };
export type User = { id: string; name: string; email: string; phone?: string | null; city?: string | null; address?: string | null; role: string; avatar?: string | null; email_verified?: boolean; two_factor_enabled?: boolean; tenant: Tenant | null };

export const VERIFY_EMAIL_PATH = '/dashboard/verify-email';
/** Hands the email typed on the login page to the forgot-password page without putting it in the URL. */
export const RESET_EMAIL_KEY = 'hisaab_reset_email';

export class ApiError extends Error {
  status: number;
  fields: Record<string, string[]>;
  /** The full JSON error body, for callers that need more than the message. */
  body: unknown;
  constructor(message: string, status: number, fields: Record<string, string[]> = {}, body: unknown = null) {
    super(message);
    this.status = status;
    this.fields = fields;
    this.body = body;
  }
}

export function getToken(): string | null {
  return typeof window === 'undefined' ? null : localStorage.getItem(TOKEN_KEY);
}

export function saveSession(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/** Signs out a session that was just created on the wrong host, so it doesn't linger. */
export async function discardSession(token: string) {
  try {
    await fetch(API_BASE + '/logout', { method: 'POST', headers: { Accept: 'application/json', Authorization: `Bearer ${token}` } });
  } catch {
    /* best effort */
  }
  clearSession();
}

export function homeFor(user: User) {
  return user.role === 'super_admin' ? '/super-admin' : '/dashboard';
}

export async function api<T = unknown>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(API_BASE + path, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError("We couldn't reach Hisaab. Check your internet connection and try again.", 0);
  }

  const data = await res.json().catch(() => null);
  if (res.ok) return data as T;

  if (res.status === 401 && token && typeof window !== 'undefined') {
    clearSession();
    window.location.href = '/login?expired=1';
  }
  // Our own 429s carry a specific message and retry_after; the framework's rate limiter does not.
  if (res.status === 429) throw new ApiError(data?.retry_after ? data.message : 'Too many attempts. Please wait a minute and try again.', 429, {}, data);
  const fields: Record<string, string[]> = data?.errors || {};
  const first = Object.values(fields).flat()[0];
  const message = first || data?.message || (res.status >= 500 ? 'Something went wrong on our side. Please try again.' : 'Request failed.');
  throw new ApiError(message, res.status, fields, data);
}

export type Paginated<T> = { data: T[]; current_page: number; last_page: number; total: number; per_page: number };
