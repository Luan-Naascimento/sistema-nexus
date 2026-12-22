// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8');

function token(name: string): string {
  const match = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`, 'i'));
  if (!match?.[1]) throw new Error(`token --color-${name} não encontrado`);
  return match[1];
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

const BRANCO = '#ffffff';

// WCAG 2.1 AA: 4.5:1 para texto normal.
const pares: Array<[string, string, string]> = [
  ['body', BRANCO, 'texto principal sobre branco'],
  ['ink', BRANCO, 'títulos sobre branco'],
  ['muted', BRANCO, 'texto de apoio e placeholder sobre branco'],
  ['muted', 'soft', 'texto de apoio sobre o fundo suave'],
  ['brand', BRANCO, 'links azuis sobre branco'],
  ['danger', BRANCO, 'mensagem de erro sobre branco'],
  ['danger', 'danger-bg', 'erro sobre o fundo de erro'],
  ['success', BRANCO, 'verde de sucesso sobre branco'],
  ['success', 'success-bg', 'verde sobre o fundo de sucesso'],
];

describe('contraste dos tokens (WCAG AA)', () => {
  for (const [frente, fundo, descricao] of pares) {
    it(`${descricao}`, () => {
      const corFundo = fundo.startsWith('#') ? fundo : token(fundo);
      expect(contrast(token(frente), corFundo)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('texto branco sobre o botão azul', () => {
    expect(contrast(BRANCO, token('brand'))).toBeGreaterThanOrEqual(4.5);
  });

  it('texto claro do painel de marca sobre a tinta escura', () => {
    expect(contrast(token('on-ink'), token('ink'))).toBeGreaterThanOrEqual(4.5);
  });
});
