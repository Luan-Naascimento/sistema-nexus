import { cn } from '@/lib/cn';

interface LogoProps {
  /** `light` para fundo escuro, `dark` para fundo claro. */
  tone?: 'light' | 'dark';
  className?: string;
}

export function Logo({ tone = 'dark', className }: LogoProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-3 text-[18px]',
        tone === 'light' ? 'text-white' : 'text-ink',
        className,
      )}
    >
      <svg aria-hidden viewBox="0 0 36 36" className="size-9 shrink-0">
        <rect width="36" height="36" rx="9" fill="var(--color-brand-tile)" />
        <path
          d="M11 26V10l14 16V10"
          fill="none"
          stroke="#fff"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="11" cy="10" r="2.4" fill="#fff" />
        <circle cx="25" cy="26" r="2.4" fill="#fff" />
      </svg>
      <span>
        Sistema <strong className="font-semibold">Nexus</strong>
      </span>
    </span>
  );
}
