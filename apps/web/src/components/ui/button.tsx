import { cva, type VariantProps } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

const buttonStyles = cva(
  [
    'inline-flex h-[50px] items-center justify-center gap-2 rounded-control px-5',
    'text-[15px] font-semibold transition-colors',
    'outline-none focus-visible:ring-4 focus-visible:ring-brand/16',
    'disabled:cursor-not-allowed disabled:opacity-60',
  ],
  {
    variants: {
      variant: {
        primary: 'bg-brand text-white hover:bg-[#0f4cae] active:bg-[#0c3f93]',
        secondary:
          'border border-line-strong bg-white text-ink hover:bg-soft active:bg-line focus-visible:border-brand',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);

export interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonStyles> {
  /** Mostra o indicador de carregamento e bloqueia novos cliques. */
  loading?: boolean;
}

export function Button({
  variant,
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonStyles({ variant }), className)}
      {...props}
    >
      {loading ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : null}
      {children}
    </button>
  );
}
