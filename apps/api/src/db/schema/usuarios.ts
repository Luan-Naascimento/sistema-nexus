import { sql } from 'drizzle-orm';
import { boolean, check, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { momento, novoId } from './_tipos.ts';

export const usuarios = pgTable(
  'usuarios',
  {
    id: uuid('id').primaryKey().$defaultFn(novoId),
    /** Sempre na forma normalizada (`normalizeEmail`). */
    email: text('email').notNull().unique(),
    nome: text('nome').notNull(),
    ativo: boolean('ativo').notNull().default(true),
    criadoEm: momento('criado_em').notNull().defaultNow(),
  },
  (t) => [check('usuarios_email_minusculo', sql`${t.email} = lower(${t.email})`)],
);

/** A senha mora numa tabela à parte para nunca vir junto sem querer em consultas de usuário. */
export const credenciais = pgTable('credenciais', {
  usuarioId: uuid('usuario_id')
    .primaryKey()
    .references(() => usuarios.id, { onDelete: 'cascade' }),
  senhaHash: text('senha_hash').notNull(),
  atualizadaEm: momento('atualizada_em').notNull().defaultNow(),
});
