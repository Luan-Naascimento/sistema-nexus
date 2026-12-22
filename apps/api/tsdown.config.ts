import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/server.ts'],
  format: 'esm',
  platform: 'node',
  target: 'node22',
  clean: true,
  // O pacote compartilhado exporta TypeScript puro: precisa entrar no bundle.
  deps: { alwaysBundle: ['@nexus/shared'] },
});
