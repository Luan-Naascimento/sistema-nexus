import type { CounterStore } from './counter-store.ts';

/** Regras do plano de login (fase 1). */
export const REGRAS = {
  /** Erros seguidos (conta + IP) a partir dos quais o Turnstile volta a ser exigido. */
  falhasParaCaptcha: 3,
  /** Erros seguidos (conta + IP) a partir dos quais a entrada pausa. */
  falhasParaPausa: 5,
  /** Pausa em segundos para o 5º erro, o 6º e do 7º em diante. */
  pausas: [60, 300, 900],
  /** Erros na conta (de qualquer IP) em 1 hora que exigem Turnstile para todos. */
  falhasDaContaParaCaptcha: 10,
  janelaFalhasSegundos: 3600,
  identify: { limite: 30, janelaSegundos: 60 },
  login: { limite: 20, janelaSegundos: 600 },
} as const;

export type AttemptCheck =
  { blocked: true; retryAfterSeconds: number } | { blocked: false; captchaRequired: boolean };

export interface AttemptPolicy {
  /** Limite de requisições por IP. Devolve quantos segundos esperar quando estoura. */
  hitIpLimit(
    scope: 'identify' | 'login',
    ip: string,
  ): Promise<{ allowed: true } | { allowed: false; retryAfterSeconds: number }>;
  /** Estado de uma conta neste IP antes de conferir a senha. */
  check(emailKey: string, ip: string): Promise<AttemptCheck>;
  /** Registra um erro de senha. Depois do 5º erro, inicia a pausa. */
  recordFailure(emailKey: string, ip: string): Promise<{ failures: number; pauseSeconds: number }>;
  /** Senha certa: zera os erros desta conta neste IP. */
  recordSuccess(emailKey: string, ip: string): Promise<void>;
}

function pausaParaFalhas(failures: number): number {
  if (failures < REGRAS.falhasParaPausa) return 0;
  const indice = Math.min(failures - REGRAS.falhasParaPausa, REGRAS.pausas.length - 1);
  return REGRAS.pausas[indice] ?? 0;
}

/**
 * Política de tentativas. A conta nunca é trancada: o que existe é uma pausa
 * curta para aquele par conta + IP, e o Turnstile obrigatório quando as falhas
 * se acumulam. As chaves usam um hash do e-mail e valem também para e-mails que
 * não existem, para o comportamento ser igual nos dois casos.
 */
export function createAttemptPolicy(store: CounterStore): AttemptPolicy {
  const keys = (emailKey: string, ip: string) => ({
    fails: `login:fails:${emailKey}:${ip}`,
    pause: `login:pause:${emailKey}:${ip}`,
    account: `login:account:${emailKey}`,
  });

  return {
    async hitIpLimit(scope, ip) {
      const { limite, janelaSegundos } = REGRAS[scope];
      const key = `ratelimit:${scope}:${ip}`;
      const count = await store.increment(key, janelaSegundos);
      if (count <= limite) return { allowed: true };
      return { allowed: false, retryAfterSeconds: Math.max(await store.ttl(key), 1) };
    },

    async check(emailKey, ip) {
      const k = keys(emailKey, ip);
      const pauseLeft = await store.ttl(k.pause);
      if (pauseLeft > 0) return { blocked: true, retryAfterSeconds: pauseLeft };

      const [fails, accountFails] = await Promise.all([store.get(k.fails), store.get(k.account)]);
      return {
        blocked: false,
        captchaRequired:
          fails >= REGRAS.falhasParaCaptcha || accountFails >= REGRAS.falhasDaContaParaCaptcha,
      };
    },

    async recordFailure(emailKey, ip) {
      const k = keys(emailKey, ip);
      const failures = await store.increment(k.fails, REGRAS.janelaFalhasSegundos, { renew: true });
      await store.increment(k.account, REGRAS.janelaFalhasSegundos, { renew: true });
      const pauseSeconds = pausaParaFalhas(failures);
      if (pauseSeconds > 0) await store.set(k.pause, 1, pauseSeconds);
      return { failures, pauseSeconds };
    },

    async recordSuccess(emailKey, ip) {
      const k = keys(emailKey, ip);
      await store.delete(k.fails, k.pause);
    },
  };
}
