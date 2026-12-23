import { identifyRequestSchema, loginRequestSchema } from '@nexus/shared';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { CookieConfig, Guards } from './guards.ts';
import type { AuthService, ClientContext } from './service.ts';

function clientOf(request: FastifyRequest): ClientContext {
  const userAgent = request.headers['user-agent'];
  return {
    ip: request.ip,
    ...(userAgent ? { userAgent } : {}),
    log: request.log,
  };
}

export interface AuthRoutesOptions {
  service: AuthService;
  guards: Guards;
  cookie: CookieConfig;
}

export async function authRoutes(app: FastifyInstance, opts: AuthRoutesOptions): Promise<void> {
  const { service, guards, cookie } = opts;

  app.post('/auth/identify', async (request) => {
    const body = identifyRequestSchema.parse(request.body);
    return service.identify(body, clientOf(request));
  });

  app.post('/auth/login', async (request, reply) => {
    const body = loginRequestSchema.parse(request.body);
    const { session, token, maxAgeSeconds } = await service.login(body, clientOf(request));
    reply.setCookie(cookie.name, token, {
      ...cookie.options,
      ...(maxAgeSeconds ? { maxAge: maxAgeSeconds } : {}),
    });
    return session;
  });

  // Sempre 204: quem já estava deslogado não precisa saber disso.
  app.post('/auth/logout', async (request, reply) => {
    await service.logout(request.cookies[cookie.name], clientOf(request));
    reply.clearCookie(cookie.name, cookie.options);
    return reply.status(204).send();
  });

  app.get('/auth/session', { preHandler: guards.requireAuth }, async (request) => request.auth);
}
