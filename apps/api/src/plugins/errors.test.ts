import { apiErrorSchema } from '@nexus/shared';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createTestApp } from '../test/helpers.ts';

let app: FastifyInstance | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

const SEGREDO = 'senha=123 postgres://usuario:abc@banco/nexus';

function appComRotasDeErro(): Promise<FastifyInstance> {
  return createTestApp(undefined, (instance) => {
    instance.get('/api/boom', () => {
      throw new Error(`falha interna: ${SEGREDO}`);
    });
    instance.get('/api/zod', () => z.object({ nome: z.string() }).parse({}));
    instance.post('/api/eco', async (request) => request.body);
  });
}

describe('tratamento de erros', () => {
  it('404 sai no formato padrão com requestId igual ao cabeçalho', async () => {
    app = await appComRotasDeErro();
    const res = await app.inject({ method: 'GET', url: '/api/nao-existe' });
    expect(res.statusCode).toBe(404);
    const body = apiErrorSchema.parse(res.json());
    expect(body.error.code).toBe('NOT_FOUND');
    expect(body.error.requestId).toBeTruthy();
    expect(res.headers['x-request-id']).toBe(body.error.requestId);
  });

  it('500 não vaza mensagem, pilha nem segredo', async () => {
    app = await appComRotasDeErro();
    const res = await app.inject({ method: 'GET', url: '/api/boom' });
    expect(res.statusCode).toBe(500);
    const body = apiErrorSchema.parse(res.json());
    expect(body.error.code).toBe('INTERNAL');
    expect(res.body).not.toContain('falha interna');
    expect(res.body).not.toContain(SEGREDO);
    expect(res.body.toLowerCase()).not.toContain('stack');
    expect(res.body).not.toContain('.ts:');
  });

  it('erro de validação do Zod vira 400 VALIDATION_FAILED', async () => {
    app = await appComRotasDeErro();
    const res = await app.inject({ method: 'GET', url: '/api/zod' });
    expect(res.statusCode).toBe(400);
    expect(apiErrorSchema.parse(res.json()).error.code).toBe('VALIDATION_FAILED');
  });

  it('JSON malformado vira 400 sem expor detalhes do parser', async () => {
    app = await appComRotasDeErro();
    const res = await app.inject({
      method: 'POST',
      url: '/api/eco',
      headers: { 'content-type': 'application/json' },
      payload: '{"quebrado":',
    });
    expect(res.statusCode).toBe(400);
    const body = apiErrorSchema.parse(res.json());
    expect(body.error.code).toBe('VALIDATION_FAILED');
    expect(res.body).not.toMatch(/JSON|position|token/i);
  });

  it('ignora x-request-id enviado pelo cliente', async () => {
    app = await appComRotasDeErro();
    const res = await app.inject({
      method: 'GET',
      url: '/api/health',
      headers: { 'x-request-id': 'forjado' },
    });
    expect(res.headers['x-request-id']).not.toBe('forjado');
  });
});
