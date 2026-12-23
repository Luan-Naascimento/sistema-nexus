import type { Session } from '@nexus/shared';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { GRUPOS, MENUS } from './nav.ts';

const EM_BREVE = 'Em breve';

function ItemDesativado({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-disabled="true"
      title={EM_BREVE}
      onClick={(e) => e.preventDefault()}
      className={cn(
        'flex w-full cursor-not-allowed items-center gap-3 rounded-lg px-3 text-left text-on-ink outline-none',
        'hover:bg-white/5 focus-visible:ring-4 focus-visible:ring-white/20',
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Menu lateral. O que a pessoa não pode usar nem aparece. */
export function SidebarNav({ permissoes }: { permissoes: Session['permissoes'] }) {
  const [abertos, setAbertos] = useState<Set<string>>(
    () => new Set(['favoritos', 'administrativo']),
  );
  const pode = (p: (typeof permissoes)[number]) => permissoes.includes(p);

  const alternar = (id: string) =>
    setAbertos((atual) => {
      const novo = new Set(atual);
      if (!novo.delete(id)) novo.add(id);
      return novo;
    });

  return (
    <nav aria-label="Menu principal" className="flex flex-col gap-1 px-3">
      {GRUPOS.filter((g) => pode(g.permissao)).map((grupo) => {
        const aberto = abertos.has(grupo.id);
        const Icone = grupo.icone;
        return (
          <div key={grupo.id}>
            <button
              type="button"
              aria-expanded={aberto}
              aria-controls={`grupo-${grupo.id}`}
              onClick={() => alternar(grupo.id)}
              className="flex w-full items-center gap-3 rounded-lg bg-white/10 px-3 py-2.5 text-[14px] font-medium text-white outline-none focus-visible:ring-4 focus-visible:ring-white/20"
            >
              <Icone aria-hidden className="size-[18px]" />
              <span className="flex-1 text-left">{grupo.rotulo}</span>
              <ChevronDown
                aria-hidden
                className={cn('size-4 text-on-ink transition-transform', !aberto && '-rotate-90')}
              />
            </button>
            <ul id={`grupo-${grupo.id}`} hidden={!aberto} className="mt-1 flex flex-col">
              {grupo.filhos.map((filho) => (
                <li key={filho}>
                  <ItemDesativado className="py-2 pl-11 text-[13px]">{filho}</ItemDesativado>
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      <ul className="mt-1 flex flex-col gap-0.5">
        {MENUS.filter((m) => pode(m.permissao)).map((menu) => {
          const Icone = menu.icone;
          return (
            <li key={menu.rotulo}>
              <ItemDesativado className="py-2.5 text-[14px] font-medium">
                <Icone aria-hidden className="size-[18px]" />
                <span className="flex-1">{menu.rotulo}</span>
                <ChevronRight aria-hidden className="size-4" />
              </ItemDesativado>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
