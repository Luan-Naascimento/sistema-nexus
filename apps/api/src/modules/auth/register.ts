import cookie from '@fastify/cookie';
import type { FastifyInstance } from 'fastify';
import { Redis } from 'ioredis';
import type { Env } from '../../config/env.ts';
import type { Database } from '../../db/types.ts';
import { registerCsrfProtection } from '../../plugins/csrf.ts';
import { createAttemptPolicy } from './attempts.ts';
import { type CaptchaVerifier, createTurnstileVerifier, disabledCaptcha } from './captcha.ts';
import {
  type CounterStore,
  createMemoryCounterStore,
  createRedisCounterStore,
} from './counter-store.ts';
import { deriveKey, hmacBase64Url } from './crypto.ts';
import { cookieConfig, createGuards } from './guards.ts';
import { createPasswordHasher, type PasswordHasher } from './password.ts';
import { authRoutes } from './routes.ts';
import { createAuthService } from './service.ts';
import { createTicketSigner } from './ticket.ts';

/** Peças que os testes trocam por versões controladas. */
export interface AuthOverrides {
  hasher?: PasswordHasher;
  captcha?: CaptchaVerifier;
  store?: CounterStore;
  /** Relógio em milissegundos; padrão `Date.now`. */
  now?: () => number;
}

export async function registerAuth(
  app: FastifyInstance,
  { env, db, overrides = {} }: { env: Env; db: Database; overrides?: AuthOverrides },
): Promise<void> {
  const now = overrides.now ?? Date.now;

  let store = overrides.store;
  if (!store) {
    if (env.REDIS_URL) {
      const redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: 1, connectTimeout: 5_000 });
      redis.on('error', (err: Error) => app.log.error({ err }, 'erro no Redis'));
      app.addHook('onClose', async () => {
        redis.disconnect();
      });
      store = createRedisCounterStore(redis);
    } else {
      store = createMemoryCounterStore(now);
    }
  }

  const captcha =
    overrides.captcha ??
    (env.TURNSTILE_SECRET ? createTurnstileVerifier(env.TURNSTILE_SECRET) : disabledCaptcha);

  const emailKeySecret = deriveKey(env.SESSION_SECRET, 'email-key-v1');
  const service = createAuthService({
    db,
    hasher: overrides.hasher ?? createPasswordHasher(),
    captcha,
    attempts: createAttemptPolicy(store),
    tickets: createTicketSigner(env.SESSION_SECRET, now),
    emailKey: (email) => hmacBase64Url(emailKeySecret, email),
    now,
  });

  const cookieSettings = cookieConfig(env.NODE_ENV === 'production');
  await app.register(cookie);
  app.decorateRequest('auth', null);
  registerCsrfProtection(app, env.APP_ORIGIN);

  const guards = createGuards(service, cookieSettings);
  app.decorate('guards', guards);
  await app.register(authRoutes, {
    prefix: '/api',
    service,
    guards,
    cookie: cookieSettings,
  });
}
