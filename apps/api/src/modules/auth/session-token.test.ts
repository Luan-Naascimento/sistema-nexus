import { describe, expect, it } from 'vitest';
import { createSessionToken, hashSessionToken } from './session-token.ts';

describe('token de sessão', () => {
  it('gera tokens longos, diferentes entre si e seguros para cookie', () => {
    const tokens = new Set(Array.from({ length: 50 }, () => createSessionToken().token));
    expect(tokens.size).toBe(50);
    for (const token of tokens) expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('o hash é SHA-256 em hexadecimal, estável e diferente do token', () => {
    const { token, hash } = createSessionToken();
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(hashSessionToken(token));
    expect(hash).not.toContain(token);
  });

  it('hash conhecido (vetor de teste do SHA-256 de "abc")', () => {
    expect(hashSessionToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });
});
