const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export interface CaptchaVerifier {
  /** Falso quando o Turnstile não está configurado (só permitido fora de produção). */
  readonly enabled: boolean;
  verify(token: string | undefined, ip: string): Promise<boolean>;
}

/** Sem Turnstile configurado: aprova tudo. A configuração de ambiente proíbe isso em produção. */
export const disabledCaptcha: CaptchaVerifier = {
  enabled: false,
  verify: async () => true,
};

/**
 * Confere o token do Turnstile no servidor da Cloudflare. Qualquer falha (token
 * vazio, recusa, erro de rede, resposta estranha) conta como "não verificado":
 * na dúvida, a entrada não passa.
 */
export function createTurnstileVerifier(
  secret: string,
  fetchImpl: typeof fetch = fetch,
): CaptchaVerifier {
  return {
    enabled: true,
    async verify(token, ip) {
      if (!token) return false;
      try {
        const res = await fetchImpl(SITEVERIFY_URL, {
          method: 'POST',
          body: new URLSearchParams({ secret, response: token, remoteip: ip }),
          signal: AbortSignal.timeout(5_000),
        });
        if (!res.ok) return false;
        const data: unknown = await res.json();
        return (
          typeof data === 'object' && data !== null && 'success' in data && data.success === true
        );
      } catch {
        return false;
      }
    },
  };
}
