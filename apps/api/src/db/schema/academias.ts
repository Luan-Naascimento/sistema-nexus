import { pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { momento, novoId } from './_tipos.ts';

export const academias = pgTable('academias', {
  id: uuid('id').primaryKey().$defaultFn(novoId),
  nome: text('nome').notNull(),
  criadaEm: momento('criada_em').notNull().defaultNow(),
});
