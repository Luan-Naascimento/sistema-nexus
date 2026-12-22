import { describe, expect, it } from 'vitest';
import { emailSchema, normalizeEmail } from './email.ts';

describe('normalizeEmail', () => {
  it('tira espaços e passa para minúsculas', () => {
    expect(normalizeEmail('  ANA@Exemplo.COM.br ')).toBe('ana@exemplo.com.br');
  });

  it('converte caracteres de largura total', () => {
    expect(normalizeEmail('ａｎａ@exemplo.com')).toBe('ana@exemplo.com');
  });

  it('tira espaço Unicode (ideográfico) das pontas', () => {
    expect(normalizeEmail('\u3000ana@exemplo.com\u3000')).toBe('ana@exemplo.com');
  });

  it('é idempotente', () => {
    const once = normalizeEmail(' Ana@Exemplo.com ');
    expect(normalizeEmail(once)).toBe(once);
  });
});

describe('emailSchema', () => {
  it('aceita e normaliza um e-mail válido', () => {
    expect(emailSchema.parse(' Ana@Exemplo.com.br ')).toBe('ana@exemplo.com.br');
  });

  it('rejeita e-mail incompleto', () => {
    expect(emailSchema.safeParse('ana@').success).toBe(false);
  });

  it('rejeita vazio', () => {
    expect(emailSchema.safeParse('').success).toBe(false);
  });

  it('rejeita e-mail acima de 254 caracteres', () => {
    const longo = `${'a'.repeat(250)}@exemplo.com`;
    expect(emailSchema.safeParse(longo).success).toBe(false);
  });

  it('rejeita valor que não é texto', () => {
    expect(emailSchema.safeParse(123).success).toBe(false);
  });
});
