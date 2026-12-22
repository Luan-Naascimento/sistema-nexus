import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  notFound,
  Outlet,
} from '@tanstack/react-router';
import { HomePage } from '@/routes/home';

const rootRoute = createRootRoute({ component: Outlet });

const homeRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: HomePage });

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

const routeTree = rootRoute.addChildren([homeRoute, galleryRoute, galleryLayoutRoute]);

export const router = createRouter({ routeTree, defaultPreload: 'intent' });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
