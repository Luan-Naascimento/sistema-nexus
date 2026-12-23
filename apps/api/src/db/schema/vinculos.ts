import { PAPEIS } from '@nexus/shared';
import { index, pgEnum, pgTable, unique, uuid } from 'drizzle-orm/pg-core';
import { momento, novoId } from './_tipos.ts';
import { academias } from './academias.ts';
import { usuarios } from './usuarios.ts';

export const papelEnum = pgEnum('papel', PAPEIS);

/** Quem pode entrar em qual academia, e com qual papel. */
export const vinculos = pgTable(
  'vinculos',
  {
    id: uuid('id').primaryKey().$defaultFn(novoId),
    usuarioId: uuid('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    academiaId: uuid('academia_id')
      .notNull()
      .references(() => academias.id, { onDelete: 'cascade' }),
    papel: papelEnum('papel').notNull(),
    criadoEm: momento('criado_em').notNull().defaultNow(),
  },
  (t) => [
    unique('vinculos_usuario_academia_unico').on(t.usuarioId, t.academiaId),
    index('vinculos_academia_idx').on(t.academiaId),
  ],
);
