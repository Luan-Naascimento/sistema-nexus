import { type Permissao, papelTemPermissao, type Session } from '@nexus/shared';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from '../../plugins/errors.ts';
import type { AuthService } from './service.ts';

declare module 'fastify' {
  interface FastifyInstance {
    /** Guardas de rota: `app.guards.requireAuth`, `app.guards.requirePermission('x:ver')`. */
    guards: Guards;
  }
  interface FastifyRequest {
    /** Preenchido pelas guardas `requireAuth` e `requirePermission`. */
    auth: Session | null;
  }
}

export interface CookieConfig {
  name: string;
  options: { httpOnly: true; sameSite: 'lax'; secure: boolean; path: '/' };
}

export function cookieConfig(production: boolean): CookieConfig {
  return {
    // `__Host-` obriga Secure, Path=/ e proíbe Domain: o cookie não vaza para subdomínios.
    // Em desenvolvimento (HTTP) o navegador recusaria o prefixo.
    name: production ? '__Host-sid' : 'sid',
    options: { httpOnly: true, sameSite: 'lax', secure: production, path: '/' },
  };
}

type Guard = (request: FastifyRequest, reply: FastifyReply) => Promise<void>;

export interface Guards {
  requireAuth: Guard;
  requirePermission: (permissao: Permissao) => Guard;
}

export function createGuards(service: AuthService, cookie: CookieConfig): Guards {
  const requireAuth: Guard = async (request, reply) => {
    const token = request.cookies[cookie.name];
    const session = token && token.length <= 128 ? await service.sessionFor(token) : null;
    if (!session) {
      // Cookie que não vale mais: manda o navegador esquecê-lo.
      if (token) reply.clearCookie(cookie.name, cookie.options);
      throw new AppError(401, 'UNAUTHENTICATED');
    }
    request.auth = session;
  };

  return {
    requireAuth,
    requirePermission: (permissao) => async (request, reply) => {
      await requireAuth(request, reply);
      if (!request.auth || !papelTemPermissao(request.auth.papel, permissao)) {
        throw new AppError(403, 'FORBIDDEN');
      }
    },
  };
}
