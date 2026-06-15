import { apiUrl } from './api-url';

interface ApiFetchOptions {
  auth?: boolean;
  redirectOnUnauthorized?: boolean;
}

export class ApiError extends Error {
  status: number;
  payload: unknown;

  constructor(message: string, status: number, payload: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

function getErrorMessage(payload: unknown, fallback: string) {
  if (payload && typeof payload === 'object' && 'message' in payload) {
    const message = (payload as { message?: unknown }).message;
    if (Array.isArray(message)) return message.join(', ');
    if (typeof message === 'string') return message;
  }

  return fallback;
}

function clearSessionAndRedirect() {
  if (typeof window === 'undefined') return;

  localStorage.removeItem('access_token');
  localStorage.removeItem('user');

  if (!window.location.pathname.startsWith('/login')) {
    window.location.href = '/login?expired=1';
  }
}

export async function apiFetch(
  path: string,
  init: RequestInit = {},
  options: ApiFetchOptions = {},
) {
  const { auth = true, redirectOnUnauthorized = true } = options;
  const headers = new Headers(init.headers);

  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (auth) {
    const token =
      typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;

    if (!token) {
      if (redirectOnUnauthorized) clearSessionAndRedirect();
      throw new ApiError('Sua sessão expirou. Entre novamente.', 401);
    }

    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = path.startsWith('http') ? path : `${apiUrl}${path}`;
  const response = await fetch(url, { ...init, headers });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const fallback =
      response.status === 401
        ? 'Sua sessão expirou. Entre novamente.'
        : response.status === 403
          ? 'Seu plano precisa estar ativo para acessar este recurso.'
          : 'Não foi possível concluir a solicitação.';
    const message = getErrorMessage(payload, fallback);

    if (response.status === 401 && redirectOnUnauthorized) {
      clearSessionAndRedirect();
    }

    throw new ApiError(message, response.status, payload);
  }

  return response;
}

export async function apiJson<T>(
  path: string,
  init: RequestInit = {},
  options: ApiFetchOptions = {},
) {
  const response = await apiFetch(path, init, options);
  return (await response.json()) as T;
}
