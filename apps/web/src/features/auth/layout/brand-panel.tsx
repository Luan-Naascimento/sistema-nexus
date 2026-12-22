import { Logo } from '@/components/brand/logo';
import { cn } from '@/lib/cn';
import { BrandIllustration } from './brand-illustration.tsx';

export const HEADLINE = 'Alunos, acessos e caixa no mesmo lugar.';
export const SUBTITLE = 'Acompanhe a academia de qualquer dispositivo, a qualquer hora.';

function Indicators() {
  return (
    <div aria-hidden className="flex items-center gap-1.5">
      <span className="h-1 w-10 rounded-full bg-white" />
      <span className="h-1 w-4 rounded-full bg-[#3a4f7a]" />
      <span className="h-1 w-4 rounded-full bg-[#3a4f7a]" />
    </div>
  );
}

/** Painel escuro da esquerda no computador. */
export function BrandPanel({ className }: { className?: string }) {
  return (
    <aside
      className={cn('relative flex-col overflow-hidden bg-ink px-14 pt-12 pb-[26px]', className)}
    >
      <Logo tone="light" />

      <div className="mt-[72px] max-w-[560px]">
        <p className="text-[44px] leading-[52px] font-medium text-white">{HEADLINE}</p>
        <p className="mt-5 text-[16px] text-on-ink">{SUBTITLE}</p>
        <div className="mt-6">
          <Indicators />
        </div>
      </div>

      <div className="absolute bottom-[117px] left-0 hidden xl:tall:block">
        <BrandIllustration />
      </div>

      <p className="mt-auto text-[12px] text-faint">Dados ilustrativos</p>
    </aside>
  );
}

/** Faixa escura do topo no celular, com a mesma mensagem em tamanho menor. */
export function BrandHeader({ className }: { className?: string }) {
  return (
    <header className={cn('relative overflow-hidden bg-ink px-6 pt-8 pb-14', className)}>
      <Logo tone="light" className="text-[16px] [&_svg]:size-8" />
      <p className="mt-8 max-w-[300px] text-[22px] leading-7 font-medium text-white">{HEADLINE}</p>
      <div className="mt-5">
        <Indicators />
      </div>
      <svg
        aria-hidden
        viewBox="0 0 130 50"
        className="absolute right-0 bottom-12 w-[130px]"
        fill="none"
      >
        <path d="M0 40H30L48 12H130" stroke="#2a4a85" strokeWidth="1.5" />
        <circle cx="48" cy="12" r="8" fill="#3b7beb" opacity="0.25" />
        <circle cx="48" cy="12" r="4.5" fill="#3b7beb" />
        <circle cx="86" cy="12" r="8" fill="#3b7beb" opacity="0.25" />
        <circle cx="86" cy="12" r="4.5" fill="#3b7beb" />
        <circle cx="30" cy="40" r="4.5" fill="#3b7beb" />
      </svg>
    </header>
  );
}
