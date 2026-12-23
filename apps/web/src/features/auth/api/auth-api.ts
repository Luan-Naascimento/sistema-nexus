import {
  type IdentifyResponse,
  identifyResponseSchema,
  type LoginRequest,
  type Session,
  sessionSchema,
} from '@nexus/shared';
import { ApiRequestError, apiFetch } from '@/lib/api';

export function identify(email: string, turnstileToken?: string): Promise<IdentifyResponse> {
  return apiFetch('/auth/identify', {
    method: 'POST',
    body: { email, ...(turnstileToken ? { turnstileToken } : {}) },
    schema: identifyResponseSchema,
  });
}

export function login(dados: LoginRequest): Promise<Session> {
  return apiFetch('/auth/login', { method: 'POST', body: dados, schema: sessionSchema });
}

export function logout(): Promise<void> {
  return apiFetch('/auth/logout', { method: 'POST' });
}

/** A sessão atual, ou `null` quando não há ninguém logado. */
export async function fetchSession(): Promise<Session | null> {
  try {
    return await apiFetch('/auth/session', { schema: sessionSchema });
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) return null;
    throw error;
  }
}
