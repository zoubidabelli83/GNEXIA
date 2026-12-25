import { clientEnv } from '../config/env.ts';
import { authFetch } from './firebase.ts';
import type { ApiErrorResponse } from '../types/index.ts';

export class ApiClientError extends Error {
  status: number;
  code?: string;
  details?: Record<string, string[]>;

  constructor(message: string, status: number, code?: string, details?: Record<string, string[]>) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function parseResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');

  if (!res.ok) {
    if (isJson) {
      const payload = (await res.json()) as Partial<ApiErrorResponse>;
      throw new ApiClientError(
        payload.error ?? `Request failed with status ${res.status}`,
        res.status,
        payload.code,
        payload.details,
      );
    }
    throw new ApiClientError(`Request failed with status ${res.status}`, res.status);
  }

  if (!isJson) {
    throw new ApiClientError('Unexpected server response format.', res.status);
  }

  return (await res.json()) as T;
}

export async function publicRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(`${clientEnv.apiBaseUrl}${path}`, {
    ...init,
    headers,
  });
  return parseResponse<T>(response);
}

export async function authenticatedRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await authFetch(`${clientEnv.apiBaseUrl}${path}`, init);
  return parseResponse<T>(response);
}
