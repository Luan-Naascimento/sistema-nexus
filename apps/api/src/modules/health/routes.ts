import { ERROR_CODES } from '@nexus/shared';
import type { FastifyInstance } from 'fastify';
import { pingDatabase } from '../../db/ping.ts';
import type { Database } from '../../db/types.ts';
import { buildError } from '../../plugins/errors.ts';

export async function healthRoutes(app: FastifyInstance, opts: { db?: Database }): Promise<void> {
  // Vivo: o processo responde. Não olha dependências.
  app.get('/health', async () => ({ status: 'ok' }));

  // Pronto: o banco responde. Usado pelo balanceador antes de mandar tráfego.
  app.get('/ready', async (request, reply) => {
    try {
      if (!opts.db) throw new Error('banco não configurado');
      await pingDatabase(opts.db);
      return { status: 'ready' };
    } catch (error) {
      request.log.warn({ err: error }, 'banco indisponível');
      return reply.status(503).send(buildError(ERROR_CODES.SERVICE_UNAVAILABLE, request.id));
    }
  });
}
