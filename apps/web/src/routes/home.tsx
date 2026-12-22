import { Logo } from '@/components/brand/logo';

/** Página provisória. A área logada (menu lateral + Início) entra na fase 1. */
export function HomePage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-soft px-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <Logo />
        <h1 className="text-[22px] font-semibold text-ink">Sistema em construção</h1>
        <p className="max-w-[360px] text-[15px] text-muted">
          A tela de login chega na próxima fase. Por enquanto, esta é só a base do projeto.
        </p>
      </div>
    </main>
  );
}
