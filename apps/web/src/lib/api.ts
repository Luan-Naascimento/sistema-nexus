import { apiErrorSchema, CSRF_HEADER, type ErrorCode } from '@nexus/shared';
import type { z } from 'zod';

export type ApiErrorCode = ErrorCode | 'NETWORK' | 'UNEXPECTED';

const MENSAGEM_REDE = 'Não foi possível conectar. Verifique sua internet e tente de novo.';
const MENSAGEM_INESPERADA = 'Algo deu errado. Tente novamente em instantes.';

/** Erro de uma chamada à API, já no formato que a interface usa. */
export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly retryAfterSeconds?: number;
  readonly captchaRequired: boolean;
  readonly requestId?: string;

  constructor(init: {
    status: number;
    code: ApiErrorCode;
    message: string;
    retryAfterSeconds?: number;
    captchaRequired?: boolean;
    requestId?: string;
  }) {
    super(init.message);
    this.name = 'ApiRequestError';
    this.status = init.status;
    this.code = init.code;
    this.captchaRequired = init.captchaRequired ?? false;
    if (init.retryAfterSeconds !== undefined) this.retryAfterSeconds = init.retryAfterSeconds;
    if (init.requestId !== undefined) this.requestId = init.requestId;
  }
}

const unauthenticatedListeners = new Set<() => void>();

/**
 * Avisa quando uma chamada de dados volta 401: a sessão acabou. As chamadas de
 * `/auth/*` ficam de fora, porque lá o 401 é parte do fluxo normal.
 */
export function onUnauthenticated(listener: () => void): () => void {
  unauthenticatedListeners.add(listener);
  return () => unauthenticatedListeners.delete(listener);
}

export interface ApiRequest<T> {
  method?: 'GET' | 'POST';
  body?: unknown;
  /** Valida a resposta de sucesso. Sem schema, devolve o JSON como veio. */
  schema?: z.ZodType<T>;
  signal?: AbortSignal;
}

export async function apiFetch<T = void>(path: string, request: ApiRequest<T> = {}): Promise<T> {
  const method = request.method ?? 'GET';
  const headers = new Headers({ accept: 'application/json' });
  // O navegador já manda o Origin sozinho; este cabeçalho fecha a proteção contra CSRF.
  if (method !== 'GET') headers.set(CSRF_HEADER, '1');
  let body: string | undefined;
  if (request.body !== undefined) {
    headers.set('content-type', 'application/json');
    body = JSON.stringify(request.body);
  }

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      credentials: 'same-origin',
      ...(body !== undefined ? { body } : {}),
      ...(request.signal ? { signal: request.signal } : {}),
    });
  } catch (error) {
    if (request.signal?.aborted) throw error;
    throw new ApiRequestError({ status: 0, code: 'NETWORK', message: MENSAGEM_REDE });
  }

  if (response.ok) {
    if (response.status === 204) return undefined as T;
    const json: unknown = await response.json().catch(() => undefined);
    if (!request.schema) return json as T;
    const parsed = request.schema.safeParse(json);
    if (parsed.success) return parsed.data;
    throw new ApiRequestError({
      status: response.status,
      code: 'UNEXPECTED',
      message: MENSAGEM_INESPERADA,
    });
  }

  const json: unknown = await response.json().catch(() => null);
  const parsed = apiErrorSchema.safeParse(json);
  const error = new ApiRequestError(
    parsed.success
      ? {
          status: response.status,
          code: parsed.data.error.code,
          message: parsed.data.error.message,
          captchaRequired: parsed.data.error.captchaRequired === true,
          ...(parsed.data.error.retryAfterSeconds !== undefined
            ? { retryAfterSeconds: parsed.data.error.retryAfterSeconds }
            : {}),
          ...(parsed.data.error.requestId ? { requestId: parsed.data.error.requestId } : {}),
        }
      : {
          status: response.status,
          code: response.status >= 500 ? 'SERVICE_UNAVAILABLE' : 'UNEXPECTED',
          message: MENSAGEM_INESPERADA,
        },
  );

  if (error.status === 401 && error.code === 'UNAUTHENTICATED' && !path.startsWith('/auth/')) {
    for (const listener of unauthenticatedListeners) listener();
  }
  throw error;
}
