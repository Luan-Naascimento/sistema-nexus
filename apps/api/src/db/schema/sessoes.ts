import { boolean, index, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { momento, novoId } from './_tipos.ts';
import { academias } from './academias.ts';
import { usuarios } from './usuarios.ts';

export const sessoes = pgTable(
  'sessoes',
  {
    id: uuid('id').primaryKey().$defaultFn(novoId),
    /** SHA-256 do token do cookie. O token em si nunca é guardado. */
    tokenHash: text('token_hash').notNull().unique(),
    usuarioId: uuid('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    academiaId: uuid('academia_id')
      .notNull()
      .references(() => academias.id, { onDelete: 'cascade' }),
    manterConectado: boolean('manter_conectado').notNull().default(false),
    criadaEm: momento('criada_em').notNull().defaultNow(),
    ultimoUsoEm: momento('ultimo_uso_em').notNull().defaultNow(),
    expiraEm: momento('expira_em').notNull(),
    ip: text('ip'),
    userAgent: text('user_agent'),
  },
  (t) => [index('sessoes_usuario_idx').on(t.usuarioId), index('sessoes_expira_idx').on(t.expiraEm)],
);
