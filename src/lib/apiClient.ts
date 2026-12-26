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

function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${clientEnv.apiBaseUrl}${normalizedPath}`;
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
    if (res.status === 404) {
      throw new ApiClientError(
        'API endpoint not found (404). Verify that the backend service is deployed and VITE_API_BASE_URL is configured.',
        res.status,
        'API_UNREACHABLE',
      );
    }
    throw new ApiClientError(`Request failed with status ${res.status}`, res.status);
  }

  if (!isJson) {
    throw new ApiClientError(
      'Unexpected server response format (expected JSON). Verify VITE_API_BASE_URL points to the GNEXIA backend API.',
      res.status,
      'INVALID_API_RESPONSE',
    );
  }

  return (await res.json()) as T;
}

export async function publicRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(buildApiUrl(path), {
    ...init,
    headers,
  });
  return parseResponse<T>(response);
}

export async function authenticatedRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await authFetch(buildApiUrl(path), init);
  return parseResponse<T>(response);
}
