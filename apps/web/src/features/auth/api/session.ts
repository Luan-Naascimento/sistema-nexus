import type { Session } from '@nexus/shared';
import { type QueryClient, queryOptions, useQuery } from '@tanstack/react-query';
import { fetchSession } from './auth-api.ts';
import { sessionExpiry } from './session-expiry.ts';

export const SESSION_QUERY_KEY = ['session'] as const;

export const sessionQueryOptions = queryOptions({
  queryKey: SESSION_QUERY_KEY,
  queryFn: async ({ client }): Promise<Session | null> => {
    const atual = await fetchSession();
    // Tinha alguém logado e agora não tem mais: a sessão expirou (ou foi encerrada em outro lugar).
    const anterior = client.getQueryData<Session | null>(SESSION_QUERY_KEY);
    if (anterior && !atual) sessionExpiry.expire(anterior);
    return atual;
  },
  staleTime: 60_000,
});

export function useSession() {
  return useQuery(sessionQueryOptions);
}

export function getCachedSession(client: QueryClient): Session | null {
  return client.getQueryData<Session | null>(SESSION_QUERY_KEY) ?? null;
}
