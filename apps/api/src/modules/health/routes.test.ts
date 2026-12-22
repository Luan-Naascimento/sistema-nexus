import { apiErrorSchema } from '@nexus/shared';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createTestApp } from '../../test/helpers.ts';
import { createTestDb } from '../../test/test-db.ts';

let app: FastifyInstance | undefined;

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('GET /api/health', () => {
  it('responde 200 com status ok', async () => {
    app = await createTestApp();
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });
});

describe('GET /api/ready', () => {
  it('responde 200 quando o banco responde', async () => {
    const testDb = await createTestDb();
    app = await createTestApp(testDb.db);
    const res = await app.inject({ method: 'GET', url: '/api/ready' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ready' });
    await testDb.close();
  });

  it('responde 503 no formato padrão quando o banco falha', async () => {
    const testDb = await createTestDb();
    await testDb.close();
    app = await createTestApp(testDb.db);
    const res = await app.inject({ method: 'GET', url: '/api/ready' });
    expect(res.statusCode).toBe(503);
    const body = apiErrorSchema.parse(res.json());
    expect(body.error.code).toBe('SERVICE_UNAVAILABLE');
  });

  it('responde 503 quando não há banco configurado', async () => {
    app = await createTestApp();
    const res = await app.inject({ method: 'GET', url: '/api/ready' });
    expect(res.statusCode).toBe(503);
  });
});
