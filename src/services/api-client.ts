/**
 * AUJ Educational Platform — Typed REST API Client (/api/v1)
 * Matches AUJ-DOC-03 contract: HTTP-only cookie credentials, X-CSRF-Token on mutating routes,
 * Idempotency-Key support, X-Correlation-Id propagation, and uniform error envelope.
 *
 * NOTE: In this AI Studio React/Vite preview, `DEMO_MODE` is active because no NestJS +
 * PostgreSQL server is running. When deployed to the approved Next.js + NestJS monorepo,
 * swap the adapter inside `auj-service.ts` to invoke `apiRequest`.
 */

import type { ApiErrorEnvelope, ApiResponse } from '../types/api-contracts';
import { makeCorrelationId } from '../domain/rules';

export const API_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || '/api/v1';

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  csrfToken?: string;
  idempotencyKey?: string;
  signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
  const correlationId = makeCorrelationId();
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Correlation-Id': correlationId,
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (method !== 'GET' && options.csrfToken) {
    headers['X-CSRF-Token'] = options.csrfToken;
  }
  if (options.idempotencyKey) {
    headers['Idempotency-Key'] = options.idempotencyKey;
  }

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      credentials: 'include', // Sends HTTP-only `auj_sid` session cookie; ZERO localStorage tokens
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });

    if (res.ok) {
      const data = (await res.json()) as T;
      return {
        ok: true,
        data,
        correlationId: res.headers.get('X-Correlation-Id') ?? correlationId,
      };
    }

    let parsedError: ApiErrorEnvelope['error'] | undefined;
    try {
      const payload = (await res.json()) as ApiErrorEnvelope;
      parsedError = payload?.error;
    } catch {
      parsedError = undefined;
    }

    return {
      ok: false,
      status: res.status,
      error: parsedError ?? {
        code: 'INTERNAL_ERROR',
        message: 'Unexpected server response.',
        correlationId,
        timestamp: new Date().toISOString(),
      },
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Network unavailable.',
        correlationId,
        timestamp: new Date().toISOString(),
      },
    };
  }
}
