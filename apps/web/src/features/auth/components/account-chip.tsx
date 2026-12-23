import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Cartão com a inicial, o nome e o e-mail de quem está entrando. */
export function AccountChip({
  nome,
  email,
  action,
  className,
}: {
  nome?: string | undefined;
  email: string;
  action?: ReactNode;
  className?: string;
}) {
  const titulo = nome ?? email;
  const inicial = titulo.trim().charAt(0).toUpperCase() || '?';

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-control border border-line bg-soft px-3 py-3',
        className,
      )}
    >
      <span
        aria-hidden
        className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-[15px] font-semibold text-white"
      >
        {inicial}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-ink">{titulo}</p>
        {nome ? <p className="truncate text-[13px] text-muted">{email}</p> : null}
      </div>
      {action}
    </div>
  );
}
