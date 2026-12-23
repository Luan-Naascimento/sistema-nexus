import { PAPEL_ROTULO, type Session } from '@nexus/shared';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown, LogOut } from 'lucide-react';

export function UserMenu({ session, onSair }: { session: Session; onSair: () => void }) {
  const nome = session.usuario.nome.split(' ')[0] ?? session.usuario.nome;
  const inicial = nome.charAt(0).toUpperCase();

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={`Menu de ${nome}`}
        className="flex items-center gap-3 rounded-control py-1 pr-2 pl-1 text-left outline-none hover:bg-soft focus-visible:ring-4 focus-visible:ring-brand/16 data-[state=open]:bg-soft"
      >
        <span
          aria-hidden
          className="grid size-9 place-items-center rounded-full bg-ink text-[14px] font-semibold text-white"
        >
          {inicial}
        </span>
        <span className="hidden leading-tight sm:block">
          <span className="block text-[14px] font-semibold text-ink">{nome}</span>
          <span className="block text-[12px] text-muted">{PAPEL_ROTULO[session.papel]}</span>
        </span>
        <ChevronDown aria-hidden className="hidden size-4 text-muted sm:block" />
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-30 min-w-56 rounded-card border border-line bg-white p-1.5 shadow-lg"
        >
          <div className="px-3 py-2">
            <p className="truncate text-[14px] font-semibold text-ink">{session.usuario.nome}</p>
            <p className="truncate text-[13px] text-muted">{session.usuario.email}</p>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item
            onSelect={onSair}
            className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-[14px] text-ink outline-none data-[highlighted]:bg-soft"
          >
            <LogOut aria-hidden className="size-4" />
            Sair
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
