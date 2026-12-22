import helmet from '@fastify/helmet';
import type { FastifyInstance } from 'fastify';

/**
 * Cabeçalhos de segurança em toda resposta (inclusive 404 e erros), mais
 * `Cache-Control: no-store` e o id da requisição para suporte e logs.
 * A API só devolve JSON, então a política de conteúdo é a mais fechada possível.
 */
export async function registerSecurity(app: FastifyInstance): Promise<void> {
  await app.register(helmet, {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
    },
    referrerPolicy: { policy: 'no-referrer' },
    crossOriginResourcePolicy: { policy: 'same-origin' },
    frameguard: { action: 'deny' },
  });

  app.addHook('onSend', async (request, reply) => {
    reply.header('cache-control', 'no-store');
    reply.header('x-request-id', request.id);
  });
}
