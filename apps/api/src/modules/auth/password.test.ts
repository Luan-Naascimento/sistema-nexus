import { describe, expect, it } from 'vitest';
import { createPasswordHasher } from './password.ts';

// Parâmetros baratos: os testes não precisam de 19 MiB por senha.
const hasher = createPasswordHasher({ memoryCost: 8, timeCost: 1, parallelism: 1 });

describe('PasswordHasher', () => {
  it('gera hash Argon2id que não contém a senha', async () => {
    const hash = await hasher.hash('Senha-Forte-123');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(hash).not.toContain('Senha-Forte-123');
  });

  it('confere a senha certa e recusa a errada', async () => {
    const hash = await hasher.hash('Senha-Forte-123');
    expect(await hasher.verify(hash, 'Senha-Forte-123')).toBe(true);
    expect(await hasher.verify(hash, 'senha-forte-123')).toBe(false);
    expect(await hasher.verify(hash, '')).toBe(false);
  });

  it('gera hashes diferentes para a mesma senha (sal aleatório)', async () => {
    expect(await hasher.hash('igual')).not.toBe(await hasher.hash('igual'));
  });

  it('trata hash corrompido como senha errada, sem lançar erro', async () => {
    expect(await hasher.verify('isto-nao-e-um-hash', 'qualquer')).toBe(false);
    expect(await hasher.verify('', 'qualquer')).toBe(false);
  });

  it('não corta espaços nem limita o tamanho útil da senha', async () => {
    const hash = await hasher.hash('  com espaços  ');
    expect(await hasher.verify(hash, 'com espaços')).toBe(false);
    expect(await hasher.verify(hash, '  com espaços  ')).toBe(true);
  });

  it('verifyDummy termina sem erro e sem devolver nada', async () => {
    await expect(hasher.verifyDummy('qualquer')).resolves.toBeUndefined();
  });
});
