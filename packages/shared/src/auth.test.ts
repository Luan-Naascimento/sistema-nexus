import { describe, expect, it } from 'vitest';
import { identifyRequestSchema, loginRequestSchema, sessionSchema } from './auth.ts';

describe('identifyRequestSchema', () => {
  it('normaliza o e-mail', () => {
    const r = identifyRequestSchema.parse({ email: '  ANA@Exemplo.com ' });
    expect(r.email).toBe('ana@exemplo.com');
  });

  it('rejeita e-mail inválido e corpo sem e-mail', () => {
    expect(identifyRequestSchema.safeParse({ email: 'ana' }).success).toBe(false);
    expect(identifyRequestSchema.safeParse({}).success).toBe(false);
  });

  it('rejeita token do Turnstile gigante', () => {
    const r = identifyRequestSchema.safeParse({
      email: 'a@b.co',
      turnstileToken: 'x'.repeat(3000),
    });
    expect(r.success).toBe(false);
  });
});

describe('loginRequestSchema', () => {
  it('assume manterConectado = false', () => {
    const r = loginRequestSchema.parse({ ticket: 't', senha: 'abc' });
    expect(r.manterConectado).toBe(false);
  });

  it('rejeita senha vazia e senha acima de 256 caracteres', () => {
    expect(loginRequestSchema.safeParse({ ticket: 't', senha: '' }).success).toBe(false);
    expect(loginRequestSchema.safeParse({ ticket: 't', senha: 'a'.repeat(257) }).success).toBe(
      false,
    );
  });

  it('não corta nem altera a senha (espaços contam)', () => {
    const r = loginRequestSchema.parse({ ticket: 't', senha: '  com espaços  ' });
    expect(r.senha).toBe('  com espaços  ');
  });
});

describe('sessionSchema', () => {
  it('rejeita permissão desconhecida', () => {
    const r = sessionSchema.safeParse({
      usuario: { id: '1', nome: 'Ana', email: 'a@b.co' },
      academia: { id: '2', nome: 'Academia' },
      papel: 'gerente',
      permissoes: ['tudo:fazer'],
    });
    expect(r.success).toBe(false);
  });
});
