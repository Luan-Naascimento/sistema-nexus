import { Link, useRouter } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { usePageTitle } from '@/lib/use-page-title';

export function NotFoundPage() {
  usePageTitle('Página não encontrada');
  return (
    <main className="grid min-h-dvh place-items-center bg-soft px-6">
      <div className="flex max-w-[400px] flex-col items-center gap-3 text-center">
        <h1 className="text-[22px] font-semibold text-ink">Página não encontrada</h1>
        <p className="text-[15px] text-muted">O endereço não existe ou foi movido.</p>
        <Link
          to="/"
          className="mt-2 rounded-sm text-[15px] font-medium text-brand outline-none hover:underline focus-visible:ring-4 focus-visible:ring-brand/16"
        >
          Ir para o início
        </Link>
      </div>
    </main>
  );
}

export function ErrorPage() {
  usePageTitle('Algo deu errado');
  const router = useRouter();
  return (
    <main className="grid min-h-dvh place-items-center bg-soft px-6">
      <div className="flex max-w-[400px] flex-col items-center gap-3 text-center">
        <h1 className="text-[22px] font-semibold text-ink">Não foi possível carregar</h1>
        <p className="text-[15px] text-muted">
          Verifique sua conexão e tente de novo. Se continuar, avise o suporte.
        </p>
        <Button className="mt-2" onClick={() => void router.invalidate()}>
          Tentar de novo
        </Button>
      </div>
    </main>
  );
}
