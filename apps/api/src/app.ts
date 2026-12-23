import { randomUUID } from 'node:crypto';
import Fastify, { type FastifyInstance } from 'fastify';
import type { Env } from './config/env.ts';
import type { Database } from './db/types.ts';
import { type AuthOverrides, registerAuth } from './modules/auth/register.ts';
import { healthRoutes } from './modules/health/routes.ts';
import { registerBodyParsing } from './plugins/body.ts';
import { registerErrorHandling } from './plugins/errors.ts';
import { registerSecurity } from './plugins/security.ts';

/** Confia nos N proxies mais próximos (o mesmo que `trustProxy: N`, que os tipos não aceitam). */
function trustHops(hops: number): (address: string, hop: number) => boolean {
  return (_address, hop) => hop < hops;
}

export interface BuildAppOptions {
  env: Env;
  db?: Database;
  /** Só para testes: troca o hash de senha, o Turnstile, os contadores e o relógio. */
  auth?: AuthOverrides;
}

export async function buildApp({ env, db, auth }: BuildAppOptions): Promise<FastifyInstance> {
  const app = Fastify({
    logger:
      env.NODE_ENV === 'test'
        ? false
        : {
            level: env.LOG_LEVEL,
            redact: [
              'req.headers.authorization',
              'req.headers.cookie',
              'res.headers["set-cookie"]',
            ],
          },
    // O id vem sempre de nós: confiar em um cabeçalho do cliente permitiria forjar logs.
    requestIdHeader: false,
    genReqId: () => randomUUID(),
    // Corpos de login são minúsculos; um limite baixo barra abuso barato.
    bodyLimit: 32 * 1024,
    // Só confia em X-Forwarded-For se houver proxy configurado (senão qualquer um forjaria o IP).
    trustProxy: env.TRUST_PROXY_HOPS > 0 ? trustHops(env.TRUST_PROXY_HOPS) : false,
  });

  registerErrorHandling(app);
  registerBodyParsing(app);
  await registerSecurity(app);
  await app.register(healthRoutes, { prefix: '/api', db });
  if (db) await registerAuth(app, { env, db, ...(auth ? { overrides: auth } : {}) });

  return app;
}
