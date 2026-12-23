import { z } from 'zod';

const DEV_SESSION_SECRET = 'segredo-so-para-desenvolvimento-nao-use-em-producao';
const DEV_DATABASE_URL = 'postgres://nexus:nexus@localhost:5432/nexus';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    HOST: z.string().min(1).default('127.0.0.1'),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    DATABASE_URL: z.string().min(1).optional(),
    REDIS_URL: z.string().min(1).optional(),
    SESSION_SECRET: z.string().min(32, 'precisa ter no mínimo 32 caracteres').optional(),
    APP_ORIGIN: z.url().default('http://localhost:5173'),
    TURNSTILE_SECRET: z.string().min(1).optional(),
    /** Quantos proxies confiáveis existem na frente da API (0 = nenhum, o IP vem direto da conexão). */
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    // Em produção, o limite de tentativas precisa de Redis (compartilhado entre
    // instâncias) e o Turnstile não pode ficar desligado.
    for (const name of [
      'DATABASE_URL',
      'SESSION_SECRET',
      'REDIS_URL',
      'TURNSTILE_SECRET',
    ] as const) {
      if (env[name] === undefined) {
        ctx.addIssue({ code: 'custom', path: [name], message: 'obrigatória em produção' });
      }
    }
  })
  .transform((env) => ({
    ...env,
    DATABASE_URL: env.DATABASE_URL ?? DEV_DATABASE_URL,
    SESSION_SECRET: env.SESSION_SECRET ?? DEV_SESSION_SECRET,
  }));

export type Env = z.infer<typeof envSchema>;

/**
 * Lê e valida as variáveis de ambiente. Em caso de erro, a mensagem lista
 * só os nomes das variáveis e o motivo, nunca os valores (podem ser segredos).
 * Texto vazio conta como variável ausente.
 */
export function loadEnv(source: Record<string, string | undefined>): Env {
  const present = Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== undefined && value !== ''),
  );
  const result = envSchema.safeParse(present);
  if (result.success) return result.data;

  const lines = result.error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Variáveis de ambiente inválidas:\n${lines.join('\n')}`);
}
