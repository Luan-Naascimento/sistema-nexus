import type { FastifyBaseLogger } from 'fastify';
import { eventosAuditoria } from '../../db/schema/index.ts';
import type { Database } from '../../db/types.ts';

export type TipoAuditoria =
  'login_sucesso' | 'login_falha' | 'login_bloqueado' | 'captcha_falhou' | 'logout';

export interface EventoAuditoria {
  tipo: TipoAuditoria;
  academiaId?: string | null;
  usuarioId?: string | null;
  ip?: string;
  userAgent?: string;
  /** Nunca coloque aqui senha, token, bilhete ou e-mail de quem não é usuário. */
  detalhes?: Record<string, unknown>;
}

/**
 * Grava um evento de auditoria. Se o banco falhar, o erro vai para o log e a
 * requisição segue: a auditoria nunca pode derrubar um login nem um logout.
 */
export async function registrarAuditoria(
  db: Database,
  evento: EventoAuditoria,
  log: FastifyBaseLogger,
): Promise<void> {
  try {
    await db.insert(eventosAuditoria).values({
      tipo: evento.tipo,
      academiaId: evento.academiaId ?? null,
      usuarioId: evento.usuarioId ?? null,
      ip: evento.ip ?? null,
      userAgent: evento.userAgent?.slice(0, 512) ?? null,
      detalhes: evento.detalhes ?? {},
    });
  } catch (error) {
    log.error({ err: error, tipo: evento.tipo }, 'falha ao gravar auditoria');
  }
}
