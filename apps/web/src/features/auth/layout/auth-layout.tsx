import { Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { BrandHeader, BrandPanel } from './brand-panel.tsx';

/** Endereços reais entram na fase 4 (Acabamento). */
export const AUTH_LINKS = [
  { label: 'Site', href: '#' },
  { label: 'Central de ajuda', href: '#' },
  { label: 'Contato', href: '#' },
] as const;

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-ink lg:grid lg:grid-cols-[760fr_680fr] lg:bg-white">
      <a
        href="#conteudo"
        className="sr-only rounded-control bg-white px-4 py-2 text-ink focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10"
      >
        Pular para o conteúdo
      </a>

      <BrandPanel className="hidden lg:flex" />
      <BrandHeader className="lg:hidden" />

      <div className="relative -mt-6 flex flex-1 flex-col rounded-t-3xl bg-white px-6 pt-8 pb-6 lg:mt-0 lg:rounded-none lg:px-14 lg:pt-[42px] lg:pb-[54px]">
        <nav
          aria-label="Links úteis"
          className="flex justify-center gap-7 text-[13px] text-muted max-lg:order-2 max-lg:mt-8 lg:justify-end"
        >
          {AUTH_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="rounded-sm outline-none hover:text-ink focus-visible:ring-4 focus-visible:ring-brand/16"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <main
          id="conteudo"
          className="mx-auto flex w-full max-w-[400px] flex-1 flex-col py-8 max-lg:order-1 lg:justify-center"
        >
          {children}
        </main>

        <p className="mx-auto flex w-full max-w-[400px] items-center gap-2 text-[12px] text-muted max-lg:order-3 max-lg:mt-4 max-lg:justify-center">
          <Lock aria-hidden className="size-3.5" />
          Ambiente seguro
        </p>
      </div>
    </div>
  );
}
