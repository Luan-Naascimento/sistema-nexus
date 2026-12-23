import { describe, expect, it } from 'vitest';
import { safeNextPath } from './safe-next';

describe('safeNextPath', () => {
  it.each(['/inicio', '/alunos/123', '/financeiro?mes=12&ano=2026', '/inicio#resumo'])(
    'aceita o caminho interno %s',
    (caminho) => {
      expect(safeNextPath(caminho)).toBe(caminho);
    },
  );

  it.each([
    ['endereço completo', 'https://outro-site.com/inicio'],
    ['protocolo relativo', '//outro-site.com'],
    ['protocolo relativo com barra invertida', '/\\outro-site.com'],
    ['barra invertida no meio', '/a\\b'],
    ['javascript', 'javascript:alert(1)'],
    ['data', 'data:text/html,<script>1</script>'],
    ['sem barra inicial', 'inicio'],
    ['vazio', ''],
    ['quebra de linha', '/inicio\r\nLocation: https://outro-site.com'],
    ['tabulação', '/\t/outro-site.com'],
    ['caractere de controle', '/inicio\u0000'],
    ['grande demais', `/${'a'.repeat(512)}`],
  ])('recusa %s', (_nome, valor) => {
    expect(safeNextPath(valor)).toBeUndefined();
  });

  it.each([undefined, null, 42, {}, ['/inicio']])('recusa o que não é texto (%j)', (valor) => {
    expect(safeNextPath(valor)).toBeUndefined();
  });

  it('não volta para as telas de entrada, para não criar um laço', () => {
    expect(safeNextPath('/entrar')).toBeUndefined();
    expect(safeNextPath('/entrar?next=/inicio')).toBeUndefined();
    expect(safeNextPath('/entrar/outra')).toBeUndefined();
    expect(safeNextPath('/entrar-aqui')).toBe('/entrar-aqui');
  });
});
