import { z } from 'zod';
import { emailSchema } from './email.ts';
import { PERMISSOES, papelSchema } from './permissions.ts';

/** Passo 1 do login: só o e-mail (e a prova do Turnstile, quando configurado). */
export const identifyRequestSchema = z.object({
  email: emailSchema,
  turnstileToken: z.string().max(2048).optional(),
});
export type IdentifyRequest = z.infer<typeof identifyRequestSchema>;

/** O bilhete é opaco para o front: só é devolvido no passo 2. */
export const identifyResponseSchema = z.object({
  ticket: z.string(),
  expiresInSeconds: z.number().int().positive(),
});
export type IdentifyResponse = z.infer<typeof identifyResponseSchema>;

export const SENHA_MAX = 256;

/** Passo 2: bilhete + senha. Aqui não se aplica regra de força, só um teto de tamanho. */
export const loginRequestSchema = z.object({
  ticket: z.string().min(1).max(1024),
  senha: z.string().min(1).max(SENHA_MAX),
  manterConectado: z.boolean().default(false),
  turnstileToken: z.string().max(2048).optional(),
});
export type LoginRequest = z.input<typeof loginRequestSchema>;
/** O que a API recebe depois de validar e aplicar os padrões. */
export type LoginBody = z.output<typeof loginRequestSchema>;

/** Quem está logado, em qual academia e o que pode fazer. */
export const sessionSchema = z.object({
  usuario: z.object({ id: z.string(), nome: z.string(), email: z.string() }),
  academia: z.object({ id: z.string(), nome: z.string() }),
  papel: papelSchema,
  permissoes: z.array(z.enum(PERMISSOES)),
});
export type Session = z.infer<typeof sessionSchema>;

/** Mensagem única para qualquer falha de credencial: nunca revela se a conta existe. */
export const MENSAGEM_SENHA_INCORRETA = 'Senha incorreta. Confira e tente de novo.';

/** Nome do cabeçalho que as requisições que alteram dados precisam enviar (proteção CSRF). */
export const CSRF_HEADER = 'x-nexus-csrf';
