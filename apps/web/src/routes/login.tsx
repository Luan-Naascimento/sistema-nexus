import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { SESSION_QUERY_KEY } from '@/features/auth/api/session';
import { AuthLayout } from '@/features/auth/layout/auth-layout';
import { LoginFlow } from '@/features/auth/login/login-flow';
import { usePageTitle } from '@/lib/use-page-title';

export function LoginPage({ next }: { next?: string | undefined }) {
  usePageTitle('Entrar');
  const queryClient = useQueryClient();
  const router = useRouter();

  return (
    <AuthLayout>
      <LoginFlow
        onAutenticado={(session) => {
          queryClient.setQueryData(SESSION_QUERY_KEY, session);
          // `next` já foi filtrado (só caminhos internos) quando a URL foi lida.
          router.history.push(next ?? '/inicio');
        }}
      />
    </AuthLayout>
  );
}
