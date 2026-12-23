import { Link } from '@tanstack/react-router';
import { ArrowLeft, Hourglass } from 'lucide-react';
import { AuthLayout } from '@/features/auth/layout/auth-layout';
import { usePageTitle } from '@/lib/use-page-title';

/** Tela provisória das partes que chegam nas próximas fases (criar conta, redefinir senha). */
export function EmBrevePage({ titulo, descricao }: { titulo: string; descricao: string }) {
  usePageTitle(titulo);
  return (
    <AuthLayout>
      <span
        aria-hidden
        className="grid size-14 place-items-center rounded-card bg-brand-tint text-brand"
      >
        <Hourglass className="size-6" />
      </span>
      <h1 className="mt-8 text-[28px] leading-9 font-semibold text-ink">{titulo}</h1>
      <p className="mt-2 text-[15px] text-muted">{descricao}</p>
      <Link
        to="/entrar"
        className="mt-8 inline-flex h-[50px] items-center justify-center gap-2 rounded-control border border-line-strong bg-white px-5 text-[15px] font-semibold text-ink outline-none hover:bg-soft focus-visible:ring-4 focus-visible:ring-brand/16"
      >
        <ArrowLeft aria-hidden className="size-[18px]" /> Voltar para o login
      </Link>
    </AuthLayout>
  );
}
