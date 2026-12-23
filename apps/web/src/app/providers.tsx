import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect } from 'react';
import { getCachedSession } from '@/features/auth/api/session';
import { sessionExpiry } from '@/features/auth/api/session-expiry';
import { onUnauthenticated } from '@/lib/api';

/**
 * Entrega o cache de dados ao app e liga o aviso de "sessão expirada":
 * qualquer chamada de dados que volte 401 abre o pedido de senha por cima da tela atual.
 */
export function Providers({ client, children }: { client: QueryClient; children: ReactNode }) {
  useEffect(
    () =>
      onUnauthenticated(() => {
        const session = getCachedSession(client);
        if (session) sessionExpiry.expire(session);
      }),
    [client],
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
