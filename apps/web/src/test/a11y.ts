import axe from 'axe-core';
import { expect } from 'vitest';

/**
 * Roda o axe no trecho e falha listando as violações. O contraste de cor fica
 * de fora porque o jsdom não calcula estilos: ele é conferido nos tokens
 * (veja `styles/tokens.test.ts`).
 */
export async function expectNoA11yViolations(container: HTMLElement): Promise<void> {
  const results = await axe.run(container, {
    rules: { 'color-contrast': { enabled: false } },
  });
  const resumo = results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
  expect(resumo).toEqual([]);
}
