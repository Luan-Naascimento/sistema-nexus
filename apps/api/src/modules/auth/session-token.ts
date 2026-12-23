import { randomToken, sha256Hex } from './crypto.ts';

export interface SessionToken {
  /** Vai para o cookie do navegador. Nunca é guardado nem registrado em log. */
  token: string;
  /** Vai para o banco. */
  hash: string;
}

export function createSessionToken(): SessionToken {
  const token = randomToken();
  return { token, hash: hashSessionToken(token) };
}

export function hashSessionToken(token: string): string {
  return sha256Hex(token);
}
