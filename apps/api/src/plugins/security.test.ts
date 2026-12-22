import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createTestApp } from '../test/helpers.ts';

let app: FastifyInstance | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

const rotas = [
  { nome: 'sucesso (200)', url: '/api/health', status: 200 },
  { nome: 'rota inexistente (404)', url: '/api/nao-existe', status: 404 },
  { nome: 'erro interno (500)', url: '/api/boom', status: 500 },
];

describe('cabeçalhos de segurança', () => {
  for (const rota of rotas) {
    it(`presentes em ${rota.nome}`, async () => {
      app = await createTestApp(undefined, (instance) => {
        instance.get('/api/boom', () => {
          throw new Error('falha');
        });
      });
      const res = await app.inject({ method: 'GET', url: rota.url });
      expect(res.statusCode).toBe(rota.status);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['content-security-policy']).toContain("frame-ancestors 'none'");
      expect(res.headers['content-security-policy']).toContain("default-src 'none'");
      expect(res.headers['referrer-policy']).toBe('no-referrer');
      expect(res.headers['x-frame-options']).toBe('DENY');
      expect(res.headers['cache-control']).toBe('no-store');
      expect(res.headers['strict-transport-security']).toBeTruthy();
      expect(res.headers['x-powered-by']).toBeUndefined();
    });
  }
});
