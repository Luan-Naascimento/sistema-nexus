import type { FastifyInstance } from 'fastify';

/**
 * Corpo JSON vazio vira "sem corpo" em vez de erro. É o que acontece em um
 * `fetch` que manda `content-type: application/json` num POST sem dados (como o
 * logout). O resto continua no tratamento padrão do Fastify, que já protege
 * contra `__proto__` e `constructor` malicioso.
 */
export function registerBodyParsing(app: FastifyInstance): void {
  const padrao = app.getDefaultJsonParser('error', 'error');
  app.removeContentTypeParser('application/json');
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (request, body, done) => {
    if (typeof body === 'string' && body.trim() === '') {
      done(null, undefined);
      return;
    }
    padrao(request, body as string, done);
  });
}
