import { MENSAGEM_SENHA_INCORRETA } from '@nexus/shared';
import { ApiRequestError } from '@/lib/api';

export type FalhaDeEntrada =
  /** Senha errada (ou conta que não pode entrar: a API não distingue). */
  | { tipo: 'credenciais'; mensagem: string; exigirTurnstile: boolean }
  /** Entrada pausada por tentativas demais. */
  | { tipo: 'espera'; segundos: number }
  /** Falta resolver (ou refazer) a verificação do Turnstile. */
  | { tipo: 'turnstile'; mensagem: string }
  /** O bilhete do passo 1 venceu ou é inválido: recomeçar pelo e-mail. */
  | { tipo: 'recomecar'; mensagem: string }
  | { tipo: 'generica'; mensagem: string };

const MENSAGEM_TURNSTILE = 'Confirme a verificação de segurança para continuar.';

/** Traduz um erro da API de entrada no que a tela precisa fazer. */
export function interpretarFalha(error: unknown): FalhaDeEntrada {
  if (!(error instanceof ApiRequestError)) {
    return { tipo: 'generica', mensagem: 'Algo deu errado. Tente novamente em instantes.' };
  }
  switch (error.code) {
    case 'INVALID_CREDENTIALS':
      return {
        tipo: 'credenciais',
        mensagem: error.message || MENSAGEM_SENHA_INCORRETA,
        exigirTurnstile: error.captchaRequired,
      };
    case 'RATE_LIMITED':
      return { tipo: 'espera', segundos: Math.max(error.retryAfterSeconds ?? 60, 1) };
    case 'CAPTCHA_REQUIRED':
      return { tipo: 'turnstile', mensagem: MENSAGEM_TURNSTILE };
    case 'TICKET_INVALID':
      return { tipo: 'recomecar', mensagem: error.message };
    default:
      return { tipo: 'generica', mensagem: error.message };
  }
}
