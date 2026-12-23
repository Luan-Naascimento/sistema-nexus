import type { QueryClient } from '@tanstack/react-query';
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  defaultParseSearch,
  lazyRouteComponent,
  notFound,
  Outlet,
  type RouterHistory,
  redirect,
} from '@tanstack/react-router';
import { AppShell } from '@/features/app-shell/app-shell';
import { sessionQueryOptions } from '@/features/auth/api/session';
import { ExpiredSessionDialog } from '@/features/auth/components/expired-session-dialog';
import { safeNextPath } from '@/lib/safe-next';
import { EmBrevePage } from '@/routes/em-breve';
import { InicioPage } from '@/routes/inicio';
import { LoginPage } from '@/routes/login';
import { ErrorPage, NotFoundPage } from '@/routes/status-pages';

export interface RouterContext {
  queryClient: QueryClient;
}

/**
 * Transforma um caminho interno já filtrado (`/x?y=1#z`) no destino de um redirecionamento.
 * A busca passa pelo mesmo leitor que o roteador usa nos endereços, para o `?y=1` voltar igual.
 */
function destino(caminho: string) {
  const url = new URL(caminho, 'http://nexus.local');
  return {
    to: url.pathname as '/',
    search: defaultParseSearch(url.search) as Record<string, never>,
    ...(url.hash ? { hash: url.hash.slice(1) } : {}),
  };
}

function RaizDoApp() {
  return (
    <>
      <Outlet />
      <ExpiredSessionDialog />
    </>
  );
}

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: RaizDoApp,
  notFoundComponent: NotFoundPage,
  errorComponent: ErrorPage,
});

// "/" só decide para onde ir.
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQueryOptions);
    throw redirect({ to: session ? '/inicio' : '/entrar' });
  },
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/entrar',
  // Só caminhos internos passam; qualquer outra coisa vira "sem destino".
  validateSearch: (search: Record<string, unknown>): { next?: string } => {
    const next = safeNextPath(search.next);
    return next ? { next } : {};
  },
  beforeLoad: async ({ context, search }) => {
    const session = await context.queryClient.ensureQueryData(sessionQueryOptions);
    if (session) throw redirect(destino(search.next ?? '/inicio'));
  },
  component: function Entrar() {
    const { next } = loginRoute.useSearch();
    return <LoginPage next={next} />;
  },
});

const criarContaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/criar-conta',
  component: () => (
    <EmBrevePage
      titulo="Criar conta"
      descricao="O cadastro de novas academias chega em uma próxima etapa. Por enquanto, a entrada é só para quem já tem acesso."
    />
  ),
});

const esqueciSenhaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/esqueci-minha-senha',
  component: () => (
    <EmBrevePage
      titulo="Redefinir senha"
      descricao="A redefinição de senha por e-mail chega na próxima etapa. Se precisar de ajuda agora, fale com quem administra a sua academia."
    />
  ),
});

// Tudo daqui para baixo exige sessão.
const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app',
  beforeLoad: async ({ context, location }) => {
    const session = await context.queryClient.ensureQueryData(sessionQueryOptions);
    if (!session) {
      const next = safeNextPath(location.href);
      throw redirect({
        to: '/entrar',
        search: next && next !== '/inicio' ? { next } : {},
      });
    }
  },
  component: AppShell,
});

const inicioRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/inicio',
  component: InicioPage,
});

// Galeria de componentes: existe só em desenvolvimento.
const galleryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/componentes',
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound();
  },
  component: lazyRouteComponent(() => import('@/routes/gallery'), 'GalleryPage'),
});

const galleryLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/componentes/layout',
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound();
  },
  component: lazyRouteComponent(() => import('@/routes/gallery-layout'), 'GalleryLayoutPage'),
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  criarContaRoute,
  esqueciSenhaRoute,
  appRoute.addChildren([inicioRoute]),
  galleryRoute,
  galleryLayoutRoute,
]);

export function createAppRouter(queryClient: QueryClient, history?: RouterHistory) {
  return createRouter({
    routeTree,
    context: { queryClient },
    defaultPreload: 'intent',
    ...(history ? { history } : {}),
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
