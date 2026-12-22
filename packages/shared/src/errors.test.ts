import { describe, expect, it } from 'vitest';
import { apiErrorSchema, ERROR_CODES } from './errors.ts';

describe('apiErrorSchema', () => {
  it('aceita um erro válido', () => {
    const result = apiErrorSchema.safeParse({
      error: { code: ERROR_CODES.NOT_FOUND, message: 'Não encontrado.', requestId: 'req-1' },
    });
    expect(result.success).toBe(true);
  });

  it('aceita erro sem requestId', () => {
    const result = apiErrorSchema.safeParse({
      error: { code: ERROR_CODES.INTERNAL, message: 'Algo deu errado.' },
    });
    expect(result.success).toBe(true);
  });

  it('rejeita código desconhecido', () => {
    const result = apiErrorSchema.safeParse({ error: { code: 'OUTRO', message: 'x' } });
    expect(result.success).toBe(false);
  });
});
