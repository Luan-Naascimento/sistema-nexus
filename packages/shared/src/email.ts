import { z } from 'zod';

/**
 * Forma canônica de um e-mail: Unicode compatível (NFKC, que também troca
 * espaços de largura total por espaço comum), sem espaços nas pontas e em
 * minúsculas. Usada em todo lugar que compara ou guarda e-mails.
 */
export function normalizeEmail(input: string): string {
  return input.normalize('NFKC').trim().toLowerCase();
}

export const emailSchema = z
  .string()
  .transform(normalizeEmail)
  .pipe(z.email({ error: 'Informe um e-mail válido.' }).max(254, { error: 'E-mail muito longo.' }));
