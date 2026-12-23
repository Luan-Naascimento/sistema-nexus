import type { Session } from '@nexus/shared';
import { useSyncExternalStore } from 'react';

/**
 * Guarda "a sessão expirou" e de quem era, para o aviso pedir a senha de novo
 * por cima da tela em que a pessoa estava, sem perder o que ela fazia.
 */
let expirada: Session | null = null;
const listeners = new Set<() => void>();

function notificar() {
  for (const listener of listeners) listener();
}

export const sessionExpiry = {
  get: (): Session | null => expirada,
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  expire(session: Session): void {
    if (expirada) return;
    expirada = session;
    notificar();
  },
  clear(): void {
    if (!expirada) return;
    expirada = null;
    notificar();
  },
};

export function useExpiredSession(): Session | null {
  return useSyncExternalStore(sessionExpiry.subscribe, sessionExpiry.get, () => null);
}
