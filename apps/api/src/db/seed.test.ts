import { count, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPasswordHasher } from '../modules/auth/password.ts';
import { createTestDb } from '../test/test-db.ts';
import { academias, credenciais, usuarios, vinculos } from './schema/index.ts';
import { ACADEMIA_DEV, CONTAS_DEV, SENHA_DEV, semearDesenvolvimento } from './seed.ts';
import type { Database } from './types.ts';

const hasher = createPasswordHasher({ memoryCost: 8, timeCost: 1, parallelism: 1 });

describe('seed de desenvolvimento', () => {
  let db: Database;
  let close: () => Promise<void>;
  beforeAll(async () => {
    ({ db, close } = await createTestDb());
  });
  afterAll(() => close());

  it('recusa rodar em produção e não escreve nada', async () => {
    await expect(semearDesenvolvimento(db, hasher, 'production')).rejects.toThrow(/produção/);
    const [{ total } = { total: -1 }] = await db.select({ total: count() }).from(usuarios);
    expect(total).toBe(0);
  });

  it('cria a academia, o dono e o gerente, e pode ser repetido sem duplicar', async () => {
    await semearDesenvolvimento(db, hasher, 'development');
    await semearDesenvolvimento(db, hasher, 'development');

    const contas = await db.select({ email: usuarios.email }).from(usuarios);
    expect(contas.map((c) => c.email).sort()).toEqual([
      CONTAS_DEV.dono.email,
      CONTAS_DEV.gerente.email,
    ]);
    expect(await db.select().from(academias).where(eq(academias.nome, ACADEMIA_DEV))).toHaveLength(
      1,
    );
    const papeis = await db.select({ papel: vinculos.papel }).from(vinculos);
    expect(papeis.map((p) => p.papel).sort()).toEqual(['dono', 'gerente']);

    const [credencial] = await db.select().from(credenciais).limit(1);
    expect(await hasher.verify(credencial?.senhaHash ?? '', SENHA_DEV)).toBe(true);
  });
});
