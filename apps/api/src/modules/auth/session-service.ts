import { type Papel, permissoesDoPapel, type Session } from '@nexus/shared';
import { and, eq, gt, lt } from 'drizzle-orm';
import { academias, sessoes, usuarios, vinculos } from '../../db/schema/index.ts';
import type { Database } from '../../db/types.ts';
import { createSessionToken, hashSessionToken } from './session-token.ts';

const HORA = 3600;
const DIA = 24 * HORA;

/** Sem "Manter conectado": vence depois de 8 horas sem uso. */
export const SESSAO_OCIOSA_SEGUNDOS = 8 * HORA;
/** Com "Manter conectado": 30 dias. */
export const SESSAO_LEMBRADA_SEGUNDOS = 30 * DIA;
/** Nenhuma sessão passa disto, por mais que seja usada. */
export const SESSAO_TETO_SEGUNDOS = 30 * DIA;
/** A data de vencimento só é renovada se o último uso tiver mais que isto. */
const RENOVAR_A_CADA_SEGUNDOS = 60;

export function montarSessao(dados: {
  usuario: { id: string; nome: string; email: string };
  academia: { id: string; nome: string };
  papel: Papel;
}): Session {
  return { ...dados, permissoes: [...permissoesDoPapel(dados.papel)] };
}

export interface NovaSessao {
  usuarioId: string;
  academiaId: string;
  manterConectado: boolean;
  ip?: string;
  userAgent?: string;
}

export async function criarSessao(
  db: Database,
  nova: NovaSessao,
  agora: Date,
): Promise<{ token: string; maxAgeSeconds?: number }> {
  const { token, hash } = createSessionToken();
  const ociosa = nova.manterConectado ? SESSAO_LEMBRADA_SEGUNDOS : SESSAO_OCIOSA_SEGUNDOS;
  await db.insert(sessoes).values({
    tokenHash: hash,
    usuarioId: nova.usuarioId,
    academiaId: nova.academiaId,
    manterConectado: nova.manterConectado,
    criadaEm: agora,
    ultimoUsoEm: agora,
    expiraEm: new Date(agora.getTime() + ociosa * 1000),
    ip: nova.ip ?? null,
    userAgent: nova.userAgent?.slice(0, 512) ?? null,
  });
  // Sem "Manter conectado" o cookie some quando o navegador fecha.
  return { token, ...(nova.manterConectado ? { maxAgeSeconds: ociosa } : {}) };
}

/**
 * Procura a sessão pelo token do cookie. Só vale se não venceu, se a pessoa
 * continua ativa e se o vínculo com a academia continua existindo: desativar
 * um usuário ou tirá-lo da academia derruba as sessões dele na hora.
 */
export async function buscarSessao(
  db: Database,
  token: string,
  agora: Date,
): Promise<Session | null> {
  const hash = hashSessionToken(token);
  const [linha] = await db
    .select({
      id: sessoes.id,
      manterConectado: sessoes.manterConectado,
      criadaEm: sessoes.criadaEm,
      ultimoUsoEm: sessoes.ultimoUsoEm,
      usuario: { id: usuarios.id, nome: usuarios.nome, email: usuarios.email },
      academia: { id: academias.id, nome: academias.nome },
      papel: vinculos.papel,
    })
    .from(sessoes)
    .innerJoin(usuarios, eq(usuarios.id, sessoes.usuarioId))
    .innerJoin(academias, eq(academias.id, sessoes.academiaId))
    .innerJoin(
      vinculos,
      and(eq(vinculos.usuarioId, sessoes.usuarioId), eq(vinculos.academiaId, sessoes.academiaId)),
    )
    .where(and(eq(sessoes.tokenHash, hash), gt(sessoes.expiraEm, agora), eq(usuarios.ativo, true)))
    .limit(1);

  if (!linha) return null;

  if (agora.getTime() - linha.ultimoUsoEm.getTime() >= RENOVAR_A_CADA_SEGUNDOS * 1000) {
    const ociosa = linha.manterConectado ? SESSAO_LEMBRADA_SEGUNDOS : SESSAO_OCIOSA_SEGUNDOS;
    const teto = linha.criadaEm.getTime() + SESSAO_TETO_SEGUNDOS * 1000;
    const expiraEm = new Date(Math.min(agora.getTime() + ociosa * 1000, teto));
    await db.update(sessoes).set({ ultimoUsoEm: agora, expiraEm }).where(eq(sessoes.id, linha.id));
  }

  return montarSessao({ usuario: linha.usuario, academia: linha.academia, papel: linha.papel });
}

/** Apaga a sessão e devolve de quem era (para a auditoria), ou null se não existia. */
export async function encerrarSessao(
  db: Database,
  token: string,
): Promise<{ usuarioId: string; academiaId: string } | null> {
  const [apagada] = await db
    .delete(sessoes)
    .where(eq(sessoes.tokenHash, hashSessionToken(token)))
    .returning({ usuarioId: sessoes.usuarioId, academiaId: sessoes.academiaId });
  return apagada ?? null;
}

export async function apagarSessoesVencidas(db: Database, agora: Date): Promise<void> {
  await db.delete(sessoes).where(lt(sessoes.expiraEm, agora));
}
