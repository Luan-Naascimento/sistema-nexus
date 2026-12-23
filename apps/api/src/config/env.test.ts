import { describe, expect, it } from 'vitest';
import { loadEnv } from './env.ts';

const SEGREDO_OK = 'a'.repeat(32);
const producaoCompleta = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgres://usuario:senha@banco:5432/nexus',
  SESSION_SECRET: SEGREDO_OK,
  REDIS_URL: 'redis://cache:6379',
  TURNSTILE_SECRET: 'segredo-do-turnstile',
};

describe('loadEnv', () => {
  it('usa padrões em desenvolvimento e converte a porta para número', () => {
    const env = loadEnv({ NODE_ENV: 'development', PORT: '8080' });
    expect(env.PORT).toBe(8080);
    expect(env.APP_ORIGIN).toBe('http://localhost:5173');
    expect(env.SESSION_SECRET.length).toBeGreaterThanOrEqual(32);
  });

  it('usa a porta 3001 quando não informada', () => {
    expect(loadEnv({ NODE_ENV: 'test' }).PORT).toBe(3001);
  });

  it('aceita produção completa', () => {
    expect(loadEnv(producaoCompleta).SESSION_SECRET).toBe(SEGREDO_OK);
  });

  it('recusa produção sem SESSION_SECRET', () => {
    const { SESSION_SECRET: _omitido, ...semSegredo } = producaoCompleta;
    expect(() => loadEnv(semSegredo)).toThrow(/SESSION_SECRET/);
  });

  it('recusa produção sem DATABASE_URL', () => {
    const { DATABASE_URL: _omitido, ...semBanco } = producaoCompleta;
    expect(() => loadEnv(semBanco)).toThrow(/DATABASE_URL/);
  });

  it('recusa produção sem REDIS_URL ou sem TURNSTILE_SECRET', () => {
    const { REDIS_URL: _r, ...semRedis } = producaoCompleta;
    const { TURNSTILE_SECRET: _t, ...semTurnstile } = producaoCompleta;
    expect(() => loadEnv(semRedis)).toThrow(/REDIS_URL/);
    expect(() => loadEnv(semTurnstile)).toThrow(/TURNSTILE_SECRET/);
  });

  it('aceita desenvolvimento sem Redis nem Turnstile', () => {
    const env = loadEnv({ NODE_ENV: 'development' });
    expect(env.REDIS_URL).toBeUndefined();
    expect(env.TURNSTILE_SECRET).toBeUndefined();
  });

  it('lê TRUST_PROXY_HOPS como número, com padrão 0, e recusa valores absurdos', () => {
    expect(loadEnv({ NODE_ENV: 'test' }).TRUST_PROXY_HOPS).toBe(0);
    expect(loadEnv({ NODE_ENV: 'test', TRUST_PROXY_HOPS: '1' }).TRUST_PROXY_HOPS).toBe(1);
    expect(() => loadEnv({ NODE_ENV: 'test', TRUST_PROXY_HOPS: '-1' })).toThrow(/TRUST_PROXY_HOPS/);
    expect(() => loadEnv({ NODE_ENV: 'test', TRUST_PROXY_HOPS: 'sim' })).toThrow(
      /TRUST_PROXY_HOPS/,
    );
  });

  it('recusa SESSION_SECRET com menos de 32 caracteres, em qualquer ambiente', () => {
    const curto = 'a'.repeat(31);
    expect(() => loadEnv({ ...producaoCompleta, SESSION_SECRET: curto })).toThrow(/SESSION_SECRET/);
    expect(() => loadEnv({ NODE_ENV: 'development', SESSION_SECRET: curto })).toThrow(
      /SESSION_SECRET/,
    );
  });

  it('trata texto vazio como variável ausente', () => {
    expect(() => loadEnv({ ...producaoCompleta, SESSION_SECRET: '' })).toThrow(/SESSION_SECRET/);
    expect(loadEnv({ NODE_ENV: 'development', SESSION_SECRET: '' }).SESSION_SECRET).toBeTruthy();
  });

  it('recusa APP_ORIGIN que não é URL', () => {
    expect(() => loadEnv({ NODE_ENV: 'test', APP_ORIGIN: 'localhost' })).toThrow(/APP_ORIGIN/);
  });

  it('não imprime valores de variáveis na mensagem de erro', () => {
    const valorSecreto = 'curto-demais';
    try {
      loadEnv({ ...producaoCompleta, SESSION_SECRET: valorSecreto });
      expect.unreachable('deveria ter falhado');
    } catch (error) {
      const mensagem = (error as Error).message;
      expect(mensagem).not.toContain(valorSecreto);
      expect(mensagem).not.toContain('senha@banco');
    }
  });
});
