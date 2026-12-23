import { Check, CircleAlert, LoaderCircle } from 'lucide-react';
import { cn } from '@/lib/cn';

export type EstadoVerificacao = 'verificando' | 'verificado' | 'falhou' | 'indisponivel';

const ROTULO: Record<EstadoVerificacao, string> = {
  verificando: 'Verificando…',
  verificado: 'Verificado',
  falhou: 'Não foi possível verificar',
  indisponivel: 'Verificação indisponível',
};

/** A caixa "Verificado · Protegido por Cloudflare" do desenho. Só mostra o estado. */
export function VerificationBox({
  estado,
  onRetry,
  className,
}: {
  estado: EstadoVerificacao;
  onRetry?: () => void;
  className?: string;
}) {
  const problema = estado === 'falhou' || estado === 'indisponivel';

  return (
    <div
      role="status"
      className={cn(
        'flex min-h-14 items-center gap-3 rounded-control border border-line bg-soft px-4',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'grid size-[22px] shrink-0 place-items-center rounded-full text-white',
          estado === 'verificado' && 'bg-success',
          estado === 'verificando' && 'bg-line-strong',
          problema && 'bg-danger',
        )}
      >
        {estado === 'verificado' ? <Check className="size-3.5" strokeWidth={3} /> : null}
        {estado === 'verificando' ? <LoaderCircle className="size-3.5 animate-spin" /> : null}
        {problema ? <CircleAlert className="size-3.5" /> : null}
      </span>
      <span className="text-[14px] font-medium text-ink">{ROTULO[estado]}</span>

      {estado === 'falhou' && onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-sm text-[13px] font-medium text-brand outline-none hover:underline focus-visible:ring-4 focus-visible:ring-brand/16"
        >
          Tentar de novo
        </button>
      ) : null}

      <span className="ml-auto text-[12px] text-muted">Protegido por Cloudflare</span>
    </div>
  );
}
