import { timestamp } from 'drizzle-orm/pg-core';
import { v7 as uuidv7 } from 'uuid';

/** UUIDv7: ordenável por data de criação, bom para índices. */
export const novoId = (): string => uuidv7();

/** Data e hora em UTC. */
export const momento = (nome: string) => timestamp(nome, { withTimezone: true, mode: 'date' });
