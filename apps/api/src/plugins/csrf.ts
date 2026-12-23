import { CSRF_HEADER } from '@nexus/shared';
import type { FastifyInstance } from 'fastify';
import { AppError } from './errors.ts';

const METODOS_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Proteção contra CSRF para tudo que altera dados, em camadas:
 *  1. o cookie de sessão é SameSite=Lax (o navegador já não o envia em POST de outro site);
 *  2. o cabeçalho `Origin` precisa ser exatamente o endereço do front (`APP_ORIGIN`);
 *  3. o cabeçalho `x-nexus-csrf` precisa existir. Página de outro site não consegue
 *     enviá-lo sem pedir permissão (CORS), e esta API não dá.
 * Requisição sem `Origin` é recusada: navegadores sempre o enviam em POST.
 */
export function registerCsrfProtection(app: FastifyInstance, appOrigin: string): void {
  const permitida = new URL(appOrigin).origin;

  app.addHook('onRequest', async (request) => {
    if (METODOS_SEGUROS.has(request.method)) return;
    const origem = request.headers.origin;
    const cabecalho = request.headers[CSRF_HEADER];
    if (origem !== permitida || typeof cabecalho !== 'string' || cabecalho === '') {
      request.log.warn({ origem: origem ?? null }, 'requisição recusada pela proteção CSRF');
      throw new AppError(403, 'FORBIDDEN');
    }
  });
}
