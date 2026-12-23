import { beforeEach, describe, expect, it, vi } from 'vitest';
import { contaLembrada, contasLembradas, esquecerConta, lembrarConta } from './remembered-accounts';

const ana = { email: 'ana@academia.com.br', nome: 'Ana' };
const bia = { email: 'bia@academia.com.br', nome: 'Bia' };

beforeEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('contas lembradas', () => {
  it('começa vazio', () => {
    expect(contasLembradas()).toEqual([]);
    expect(contaLembrada(ana.email)).toBeUndefined();
  });

  it('guarda a mais recente primeiro e sem repetir o e-mail', () => {
    lembrarConta(ana);
    lembrarConta(bia);
    lembrarConta({ ...ana, nome: 'Ana Paula' });
    expect(contasLembradas()).toEqual([{ ...ana, nome: 'Ana Paula' }, bia]);
  });

  it('guarda no máximo 5 contas', () => {
    for (let i = 0; i < 8; i++)
      lembrarConta({ email: `pessoa${i}@academia.com.br`, nome: `P${i}` });
    const contas = contasLembradas();
    expect(contas).toHaveLength(5);
    expect(contas[0]?.email).toBe('pessoa7@academia.com.br');
  });

  it('esquece só a conta pedida', () => {
    lembrarConta(ana);
    lembrarConta(bia);
    esquecerConta(ana.email);
    expect(contasLembradas()).toEqual([bia]);
  });

  it('ignora conteúdo corrompido ou fora do formato', () => {
    window.localStorage.setItem('nexus.contas', '{não é json');
    expect(contasLembradas()).toEqual([]);
    window.localStorage.setItem('nexus.contas', JSON.stringify([{ email: 'x', nome: 1 }]));
    expect(contasLembradas()).toEqual([]);
    window.localStorage.setItem('nexus.contas', JSON.stringify({ email: ana.email }));
    expect(contasLembradas()).toEqual([]);
  });

  it('nunca guarda senha, bilhete ou outro dado além do e-mail e do primeiro nome', () => {
    lembrarConta(ana);
    expect(Object.keys(JSON.parse(window.localStorage.getItem('nexus.contas') ?? '[]')[0])).toEqual(
      ['email', 'nome'],
    );
  });

  it('com o armazenamento bloqueado não quebra: é como se não houvesse contas', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('bloqueado', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });
    expect(contasLembradas()).toEqual([]);
    expect(() => lembrarConta(ana)).not.toThrow();
    expect(() => esquecerConta(ana.email)).not.toThrow();
  });
});
