import type { Papel } from '@nexus/shared';
import { and, eq } from 'drizzle-orm';
import type { PasswordHasher } from '../modules/auth/password.ts';
import { academias, credenciais, usuarios, vinculos } from './schema/index.ts';
import type { Database } from './types.ts';

export async function criarAcademia(db: Database, nome: string): Promise<{ id: string }> {
  const [existente] = await db
    .select({ id: academias.id })
    .from(academias)
    .where(eq(academias.nome, nome));
  if (existente) return existente;
  const [criada] = await db.insert(academias).values({ nome }).returning({ id: academias.id });
  if (!criada) throw new Error('não foi possível criar a academia');
  return criada;
}

export interface NovaConta {
  /** Já normalizado (minúsculas, sem espaços nas pontas). */
  email: string;
  nome: string;
  senha: string;
  papel?: Papel;
  academiaId?: string;
  ativo?: boolean;
}

/**
 * Cria (ou atualiza) um usuário com senha e, se `papel` e `academiaId` vierem,
 * o vínculo com a academia. Pode ser repetida sem duplicar nada.
 */
export async function criarConta(
  db: Database,
  hasher: PasswordHasher,
  conta: NovaConta,
): Promise<{ id: string }> {
  const ativo = conta.ativo ?? true;
  const [usuario] = await db
    .insert(usuarios)
    .values({ email: conta.email, nome: conta.nome, ativo })
    .onConflictDoUpdate({ target: usuarios.email, set: { nome: conta.nome, ativo } })
    .returning({ id: usuarios.id });
  if (!usuario) throw new Error('não foi possível criar o usuário');

  const senhaHash = await hasher.hash(conta.senha);
  await db
    .insert(credenciais)
    .values({ usuarioId: usuario.id, senhaHash })
    .onConflictDoUpdate({
      target: credenciais.usuarioId,
      set: { senhaHash, atualizadaEm: new Date() },
    });

  if (conta.papel && conta.academiaId) {
    const [jaVinculado] = await db
      .select({ id: vinculos.id })
      .from(vinculos)
      .where(and(eq(vinculos.usuarioId, usuario.id), eq(vinculos.academiaId, conta.academiaId)));
    if (jaVinculado) {
      await db.update(vinculos).set({ papel: conta.papel }).where(eq(vinculos.id, jaVinculado.id));
    } else {
      await db
        .insert(vinculos)
        .values({ usuarioId: usuario.id, academiaId: conta.academiaId, papel: conta.papel });
    }
  }
  return usuario;
}

/** Senhas conhecidas, só para desenvolvimento local. Nunca use este script em produção. */
export const SENHA_DEV = 'Nexus@dev2026';
export const ACADEMIA_DEV = 'Academia Nexus (desenvolvimento)';
export const CONTAS_DEV = {
  dono: { email: 'dono@nexus.local', nome: 'Luan Nascimento' },
  gerente: { email: 'gerente@nexus.local', nome: 'camille Brandão' },
} as const;

export async function semearDesenvolvimento(
  db: Database,
  hasher: PasswordHasher,
  ambiente: string,
): Promise<void> {
  if (ambiente === 'production') {
    throw new Error('O seed de desenvolvimento não roda em produção.');
  }
  const academia = await criarAcademia(db, ACADEMIA_DEV);
  await criarConta(db, hasher, {
    ...CONTAS_DEV.dono,
    senha: SENHA_DEV,
    papel: 'dono',
    academiaId: academia.id,
  });
  await criarConta(db, hasher, {
    ...CONTAS_DEV.gerente,
    senha: SENHA_DEV,
    papel: 'gerente',
    academiaId: academia.id,
  });
}
