import { type ApiError, ERROR_CODES, type ErrorCode } from '@nexus/shared';
import type { FastifyInstance } from 'fastify';
import { ZodError } from 'zod';

const MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_FAILED: 'Os dados enviados são inválidos.',
  INVALID_CREDENTIALS: 'E-mail ou senha incorretos.',
  RATE_LIMITED: 'Muitas tentativas. Aguarde um pouco e tente de novo.',
  CAPTCHA_REQUIRED: 'Confirme que você não é um robô para continuar.',
  TICKET_INVALID: 'A verificação expirou. Informe o e-mail de novo.',
  UNAUTHENTICATED: 'Sua sessão não é válida. Entre de novo.',
  FORBIDDEN: 'Você não tem permissão para fazer isso.',
  NOT_FOUND: 'Recurso não encontrado.',
  SERVICE_UNAVAILABLE: 'Serviço indisponível no momento. Tente novamente em instantes.',
  INTERNAL: 'Algo deu errado. Tente novamente em instantes.',
};

export function buildError(
  code: ErrorCode,
  requestId: string,
  extra: { message?: string; retryAfterSeconds?: number; captchaRequired?: true } = {},
): ApiError {
  const { message, retryAfterSeconds, captchaRequired } = extra;
  return {
    error: {
      code,
      message: message ?? MESSAGES[code],
      requestId,
      ...(retryAfterSeconds ? { retryAfterSeconds } : {}),
      ...(captchaRequired ? { captchaRequired } : {}),
    },
  };
}

/** Erro esperado, com status HTTP e código do contrato. Quem lança já decidiu a resposta. */
export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly extra: { message?: string; retryAfterSeconds?: number; captchaRequired?: true };

  constructor(
    status: number,
    code: ErrorCode,
    extra: { message?: string; retryAfterSeconds?: number; captchaRequired?: true } = {},
  ) {
    super(code);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function statusOf(error: unknown): number {
  if (typeof error === 'object' && error !== null && 'statusCode' in error) {
    const { statusCode } = error;
    if (typeof statusCode === 'number') return statusCode;
  }
  return 500;
}

function codeForStatus(status: number): ErrorCode {
  switch (status) {
    case 401:
      return ERROR_CODES.UNAUTHENTICATED;
    case 403:
      return ERROR_CODES.FORBIDDEN;
    case 404:
      return ERROR_CODES.NOT_FOUND;
    case 429:
      return ERROR_CODES.RATE_LIMITED;
    default:
      return ERROR_CODES.VALIDATION_FAILED;
  }
}

/**
 * Toda resposta de erro sai no formato `{ error: { code, message, requestId } }`.
 * Erros 5xx nunca expõem a mensagem original nem a pilha: vão só para o log.
 */
export function registerErrorHandling(app: FastifyInstance): void {
  app.setNotFoundHandler((request, reply) => {
    return reply.status(404).send(buildError(ERROR_CODES.NOT_FOUND, request.id));
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      if (error.extra.retryAfterSeconds) {
        reply.header('retry-after', String(error.extra.retryAfterSeconds));
      }
      return reply.status(error.status).send(buildError(error.code, request.id, error.extra));
    }

    if (error instanceof ZodError) {
      return reply.status(400).send(buildError(ERROR_CODES.VALIDATION_FAILED, request.id));
    }

    const status = statusOf(error);
    if (status >= 400 && status < 500) {
      return reply.status(status).send(buildError(codeForStatus(status), request.id));
    }

    request.log.error({ err: error }, 'erro não tratado');
    return reply.status(500).send(buildError(ERROR_CODES.INTERNAL, request.id));
  });
}
