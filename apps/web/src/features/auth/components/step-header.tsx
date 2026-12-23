import { cn } from '@/lib/cn';

/** "Passo 1 de 2" com as duas barrinhas do desenho. */
export function StepHeader({ passo, total = 2 }: { passo: number; total?: number }) {
  return (
    <p className="flex items-center gap-3 text-[13px] text-muted">
      <span>
        Passo {passo} de {total}
      </span>
      <span aria-hidden className="flex gap-1">
        {Array.from({ length: total }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: lista fixa, sem reordenação.
            key={i}
            className={cn('h-1 w-7 rounded-full', i < passo ? 'bg-brand' : 'bg-line')}
          />
        ))}
      </span>
    </p>
  );
}
