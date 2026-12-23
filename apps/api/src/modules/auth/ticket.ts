import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { deriveKey, hmacBase64Url, safeEqual } from './crypto.ts';

export const TICKET_TTL_SECONDS = 300;

const payloadSchema = z.object({
  /** E-mail normalizado a que o bilhete pertence. */
  e: z.string(),
  /** Quando vence, em segundos desde 1970. */
  x: z.number(),
  /** Aleatório, para dois bilhetes do mesmo e-mail nunca serem iguais. */
  n: z.string(),
});

export interface TicketSigner {
  sign(email: string): string;
  /** Devolve o e-mail do bilhete, ou null se for falso, adulterado ou vencido. */
  verify(ticket: string): string | null;
}

/**
 * Bilhete do passo 1 do login: prova que o Turnstile passou para aquele e-mail
 * há menos de 5 minutos. É assinado (HMAC-SHA256), então não precisa de banco e
 * a resposta do passo 1 é idêntica exista a conta ou não.
 */
export function createTicketSigner(secret: string, now: () => number = Date.now): TicketSigner {
  const key = deriveKey(secret, 'ticket-v1');

  return {
    sign(email) {
      const payload = {
        e: email,
        x: Math.floor(now() / 1000) + TICKET_TTL_SECONDS,
        n: randomBytes(8).toString('base64url'),
      };
      const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
      return `${body}.${hmacBase64Url(key, body)}`;
    },

    verify(ticket) {
      const [body, signature, ...resto] = ticket.split('.');
      if (!body || !signature || resto.length > 0) return null;
      if (!safeEqual(signature, hmacBase64Url(key, body))) return null;

      try {
        const parsed = payloadSchema.safeParse(
          JSON.parse(Buffer.from(body, 'base64url').toString()),
        );
        if (!parsed.success) return null;
        if (parsed.data.x <= Math.floor(now() / 1000)) return null;
        return parsed.data.e;
      } catch {
        return null;
      }
    },
  };
}
