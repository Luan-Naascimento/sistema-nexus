import { index, jsonb, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { momento, novoId } from './_tipos.ts';
import { academias } from './academias.ts';
import { usuarios } from './usuarios.ts';

/**
 * Registro do que aconteceu de sensível. Nunca guarda senha, token, bilhete nem
 * e-mail digitado por quem não é usuário (para esses, só um hash do e-mail).
 */
export const eventosAuditoria = pgTable(
  'eventos_auditoria',
  {
    id: uuid('id').primaryKey().$defaultFn(novoId),
    academiaId: uuid('academia_id').references(() => academias.id, { onDelete: 'set null' }),
    usuarioId: uuid('usuario_id').references(() => usuarios.id, { onDelete: 'set null' }),
    tipo: text('tipo').notNull(),
    ip: text('ip'),
    userAgent: text('user_agent'),
    detalhes: jsonb('detalhes').$type<Record<string, unknown>>().notNull().default({}),
    criadoEm: momento('criado_em').notNull().defaultNow(),
  },
  (t) => [
    index('auditoria_usuario_idx').on(t.usuarioId, t.criadoEm),
    index('auditoria_tipo_idx').on(t.tipo, t.criadoEm),
  ],
);
