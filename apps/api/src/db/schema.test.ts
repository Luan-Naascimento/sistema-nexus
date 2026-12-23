import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb } from '../test/test-db.ts';
import {
  academias,
  credenciais,
  eventosAuditoria,
  sessoes,
  usuarios,
  vinculos,
} from './schema/index.ts';
import type { Database } from './types.ts';

let db: Database;
let close: () => Promise<void>;

beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(() => close());

/** Código SQLSTATE do Postgres dentro do erro que o Drizzle devolve. */
async function codigoDoErro(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise;
  } catch (error) {
    const causa = (error as { cause?: { code?: string } }).cause;
    return causa?.code;
  }
  return undefined;
}

async function criarUsuario(email: string) {
  const [u] = await db.insert(usuarios).values({ email, nome: 'Teste' }).returning();
  if (!u) throw new Error('falha ao criar usuário');
  return u;
}

async function criarAcademia() {
  const [a] = await db.insert(academias).values({ nome: 'Academia' }).returning();
  if (!a) throw new Error('falha ao criar academia');
  return a;
}

describe('schema', () => {
  it('gera ids UUIDv7', async () => {
    const u = await criarUsuario('v7@exemplo.com');
    expect(u.id[14]).toBe('7');
  });

  it('não aceita dois usuários com o mesmo e-mail', async () => {
    await criarUsuario('igual@exemplo.com');
    expect(await codigoDoErro(criarUsuario('igual@exemplo.com'))).toBe('23505');
  });

  it('não aceita e-mail com maiúsculas (a API normaliza antes de gravar)', async () => {
    expect(await codigoDoErro(criarUsuario('Maiuscula@Exemplo.com'))).toBe('23514');
  });

  it('um usuário só tem um vínculo por academia', async () => {
    const u = await criarUsuario('vinculo@exemplo.com');
    const a = await criarAcademia();
    await db.insert(vinculos).values({ usuarioId: u.id, academiaId: a.id, papel: 'dono' });
    const segundo = db
      .insert(vinculos)
      .values({ usuarioId: u.id, academiaId: a.id, papel: 'gerente' });
    expect(await codigoDoErro(segundo)).toBe('23505');
  });

  it('só aceita os papéis dono e gerente', async () => {
    const u = await criarUsuario('papel@exemplo.com');
    const a = await criarAcademia();
    const invalido = db
      .insert(vinculos)
      // @ts-expect-error papel inexistente de propósito
      .values({ usuarioId: u.id, academiaId: a.id, papel: 'visitante' });
    expect(await codigoDoErro(invalido)).toBe('22P02');
  });

  it('apagar o usuário apaga credencial, vínculos e sessões, e mantém a auditoria sem dono', async () => {
    const u = await criarUsuario('apagar@exemplo.com');
    const a = await criarAcademia();
    await db.insert(credenciais).values({ usuarioId: u.id, senhaHash: 'hash' });
    await db.insert(vinculos).values({ usuarioId: u.id, academiaId: a.id, papel: 'dono' });
    await db.insert(sessoes).values({
      tokenHash: 'h-apagar',
      usuarioId: u.id,
      academiaId: a.id,
      expiraEm: new Date(Date.now() + 60_000),
    });
    await db.insert(eventosAuditoria).values({ usuarioId: u.id, tipo: 'teste' });

    await db.delete(usuarios).where(eq(usuarios.id, u.id));

    expect(await db.select().from(credenciais).where(eq(credenciais.usuarioId, u.id))).toHaveLength(
      0,
    );
    expect(await db.select().from(vinculos).where(eq(vinculos.usuarioId, u.id))).toHaveLength(0);
    expect(await db.select().from(sessoes).where(eq(sessoes.usuarioId, u.id))).toHaveLength(0);
    const eventos = await db
      .select()
      .from(eventosAuditoria)
      .where(eq(eventosAuditoria.tipo, 'teste'));
    expect(eventos).toHaveLength(1);
    expect(eventos[0]?.usuarioId).toBeNull();
  });

  it('não aceita dois tokens de sessão iguais', async () => {
    const u = await criarUsuario('token@exemplo.com');
    const a = await criarAcademia();
    const nova = () =>
      db.insert(sessoes).values({
        tokenHash: 'mesmo-hash',
        usuarioId: u.id,
        academiaId: a.id,
        expiraEm: new Date(Date.now() + 60_000),
      });
    await nova();
    expect(await codigoDoErro(nova())).toBe('23505');
  });
});
