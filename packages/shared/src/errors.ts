import { z } from 'zod';

export const ERROR_CODES = {
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  RATE_LIMITED: 'RATE_LIMITED',
  CAPTCHA_REQUIRED: 'CAPTCHA_REQUIRED',
  TICKET_INVALID: 'TICKET_INVALID',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  INTERNAL: 'INTERNAL',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    requestId: z.string().optional(),
    /** Só em RATE_LIMITED: quantos segundos esperar antes de tentar de novo. */
    retryAfterSeconds: z.number().int().positive().optional(),
    /** Em INVALID_CREDENTIALS: a próxima tentativa só passa com o Turnstile resolvido. */
    captchaRequired: z.literal(true).optional(),
  }),
});

export type ApiError = z.infer<typeof apiErrorSchema>;
