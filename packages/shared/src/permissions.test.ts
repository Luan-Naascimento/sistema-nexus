import { describe, expect, it } from 'vitest';
import { PERMISSOES, papelTemPermissao, permissoesDoPapel } from './permissions.ts';

describe('permissões por papel', () => {
  it('o dono tem todas as permissões', () => {
    expect(permissoesDoPapel('dono')).toEqual(PERMISSOES);
  });

  it('o gerente vê todos os painéis', () => {
    for (const p of PERMISSOES.filter((x) => x.endsWith(':ver'))) {
      expect(papelTemPermissao('gerente', p)).toBe(true);
    }
  });

  it('o gerente não gerencia usuários', () => {
    expect(papelTemPermissao('gerente', 'usuarios:gerenciar')).toBe(false);
  });
});
