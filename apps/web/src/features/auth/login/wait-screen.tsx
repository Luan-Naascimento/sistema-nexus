import { Link } from '@tanstack/react-router';
import { ArrowLeft, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatarTempo, useCountdown } from './use-countdown.ts';

/** Tela da pausa por tentativas demais: contagem regressiva e saídas. */
export function WaitScreen({ segundos, onVoltar }: { segundos: number; onVoltar: () => void }) {
  const { restante, decorrido } = useCountdown(segundos);
  const liberado = restante === 0;

  return (
    <>
      <span
        aria-hidden
        className="grid size-14 place-items-center rounded-card bg-danger-bg text-danger"
      >
        <Lock className="size-6" />
      </span>
      <h1 className="mt-8 text-[28px] leading-9 font-semibold text-ink">Muitas tentativas</h1>
      <p className="mt-2 text-[15px] text-muted">
        Houve várias tentativas de entrar com este e-mail. Por segurança, a entrada fica pausada por
        um tempo.
      </p>

      <div className="mt-6 rounded-card border border-line bg-soft p-5">
        <p className="text-[13px] text-muted">
          {liberado ? 'Você já pode tentar de novo.' : 'Tente de novo em'}
        </p>
        <p
          role="timer"
          aria-live="off"
          aria-label={`Tempo restante: ${formatarTempo(restante)}`}
          className="mt-3 text-[40px] leading-none font-semibold text-ink tabular-nums"
        >
          {formatarTempo(restante)}
        </p>
        <div aria-hidden className="mt-4 h-1.5 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-1000 ease-linear"
            style={{ width: `${Math.round(decorrido * 100)}%` }}
          />
        </div>
        {/* Anuncia só o fim da espera, não cada segundo. */}
        <p className="sr-only" role="status">
          {liberado ? 'Você já pode tentar de novo.' : ''}
        </p>
      </div>

      <p className="mt-6 text-[14px] text-muted">
        Esqueceu a senha? Redefina agora e entre sem esperar.
      </p>
      <Button variant="secondary" className="mt-4 w-full" onClick={onVoltar}>
        <ArrowLeft aria-hidden className="size-[18px]" /> Voltar para o login
      </Button>
      <Link
        to="/esqueci-minha-senha"
        className="mt-5 self-center rounded-sm text-[14px] font-medium text-brand outline-none hover:underline focus-visible:ring-4 focus-visible:ring-brand/16"
      >
        Redefinir minha senha
      </Link>
    </>
  );
}
