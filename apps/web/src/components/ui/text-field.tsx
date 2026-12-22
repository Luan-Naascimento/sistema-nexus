import { CircleAlert } from 'lucide-react';
import { type ComponentProps, type ReactNode, useId } from 'react';
import { cn } from '@/lib/cn';

export interface TextFieldProps extends Omit<ComponentProps<'input'>, 'size'> {
  label: string;
  /** Mensagem de erro. Quando existe, o campo é marcado como inválido. */
  error?: string;
  hint?: string;
  /** Ícone à esquerda (decorativo). */
  leading?: ReactNode;
  /** Elemento à direita, como o botão de mostrar senha ou o selo de verificado. */
  trailing?: ReactNode;
}

export function TextField({
  label,
  error,
  hint,
  leading,
  trailing,
  id,
  className,
  ...props
}: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={inputId} className="text-[13px] font-medium text-ink">
        {label}
      </label>

      <div
        className={cn(
          'flex h-[50px] items-center gap-3 rounded-control border bg-white px-3.5',
          'transition-shadow focus-within:ring-4 focus-within:ring-brand/16',
          error
            ? 'border-danger focus-within:ring-danger/16'
            : 'border-line-strong focus-within:border-brand',
        )}
      >
        {leading ? (
          <span aria-hidden className="flex shrink-0 text-muted">
            {leading}
          </span>
        ) : null}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-body outline-none placeholder:text-muted"
          {...props}
        />
        {trailing ? <span className="flex shrink-0 items-center">{trailing}</span> : null}
      </div>

      {hint ? (
        <p id={hintId} className="text-[13px] text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="flex items-center gap-1.5 text-[13px] text-danger">
          <CircleAlert aria-hidden className="size-4 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
