import type { Session } from '@nexus/shared';
import * as Dialog from '@radix-ui/react-dialog';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Outlet, useRouter } from '@tanstack/react-router';
import { Menu, Search, X } from 'lucide-react';
import { useState } from 'react';
import { logout } from '@/features/auth/api/auth-api';
import { SESSION_QUERY_KEY, useSession } from '@/features/auth/api/session';
import { useExpiredSession } from '@/features/auth/api/session-expiry';
import { cn } from '@/lib/cn';
import { SidebarNav } from './sidebar-nav';
import { UserMenu } from './user-menu';

function iniciais(nome: string): string {
  const partes = nome.split(/\s+/).filter(Boolean);
  const letras = partes.length > 1 ? [partes[0], partes[1]] : [partes[0]];
  return letras
    .map((p) => p?.charAt(0) ?? '')
    .join('')
    .toUpperCase();
}

function AcademiaChip({ nome, className }: { nome: string; className?: string }) {
  return (
    <div className={cn('flex items-center gap-3 px-5 py-5', className)}>
      <span
        aria-hidden
        className="grid size-[34px] shrink-0 place-items-center rounded-lg bg-brand-tile text-[12px] font-semibold text-white"
      >
        {iniciais(nome)}
      </span>
      <span className="truncate text-[15px] font-semibold text-white">{nome}</span>
    </div>
  );
}

function Barra({ session, comFechar = false }: { session: Session; comFechar?: boolean }) {
  return (
    <div className="flex flex-col gap-2 pb-6">
      {/* Na gaveta o botão de fechar fica no canto: o nome da academia não pode passar por baixo dele. */}
      <AcademiaChip nome={session.academia.nome} className={comFechar ? 'pr-16' : undefined} />
      <SidebarNav permissoes={session.permissoes} />
    </div>
  );
}

/** Moldura da área logada: menu lateral, barra do topo e o conteúdo da tela. */
export function AppShell() {
  const { data: sessaoAtual } = useSession();
  // Quando a sessão expira, a tela continua desenhada por baixo do aviso, com os dados de antes.
  const sessaoExpirada = useExpiredSession();
  const session = sessaoAtual ?? sessaoExpirada;
  const queryClient = useQueryClient();
  const router = useRouter();
  const [gavetaAberta, setGavetaAberta] = useState(false);
  const [erroAoSair, setErroAoSair] = useState(false);

  const sair = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      // Apaga tudo o que estava em memória: o próximo usuário do aparelho não vê nada deste.
      queryClient.clear();
      queryClient.setQueryData(SESSION_QUERY_KEY, null);
      router.history.push('/entrar');
    },
    // Se o servidor não confirmou, a sessão continua valendo: não finge que saiu.
    onError: () => setErroAoSair(true),
  });

  if (!session) return null;

  return (
    <div className="min-h-dvh bg-soft lg:grid lg:grid-cols-[256px_1fr]">
      <a
        href="#conteudo"
        className="sr-only rounded-control bg-white px-4 py-2 text-ink focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50"
      >
        Pular para o conteúdo
      </a>

      <aside className="hidden bg-ink lg:block">
        <div className="sticky top-0 max-h-dvh overflow-y-auto">
          <Barra session={session} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white px-4 lg:px-8">
          <Dialog.Root open={gavetaAberta} onOpenChange={setGavetaAberta}>
            <Dialog.Trigger
              aria-label="Abrir menu"
              className="grid size-10 place-items-center rounded-control text-ink outline-none hover:bg-soft focus-visible:ring-4 focus-visible:ring-brand/16 lg:hidden"
            >
              <Menu aria-hidden className="size-5" />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/60 lg:hidden" />
              <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-[280px] overflow-y-auto bg-ink outline-none lg:hidden">
                <Dialog.Title className="sr-only">Menu principal</Dialog.Title>
                <Dialog.Description className="sr-only">
                  Navegação entre as áreas do sistema.
                </Dialog.Description>
                <Dialog.Close
                  aria-label="Fechar menu"
                  className="absolute top-4 right-3 grid size-9 place-items-center rounded-lg text-on-ink outline-none hover:bg-white/10 focus-visible:ring-4 focus-visible:ring-white/20"
                >
                  <X aria-hidden className="size-5" />
                </Dialog.Close>
                <Barra session={session} comFechar />
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>

          <div className="relative hidden max-w-[380px] flex-1 md:block">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              disabled
              aria-label="Buscar aluno por nome ou matrícula"
              title="Em breve"
              placeholder="Buscar aluno por nome ou matrícula"
              className="h-10 w-full cursor-not-allowed rounded-control border border-line bg-soft pr-3 pl-9 text-[14px] placeholder:text-muted"
            />
          </div>

          <div className="ml-auto">
            <UserMenu session={session} onSair={() => sair.mutate()} />
          </div>
        </header>

        <main id="conteudo" className="flex-1 px-4 py-6 lg:px-8">
          {erroAoSair ? (
            <p
              role="alert"
              className="mb-4 rounded-control bg-danger-bg px-4 py-3 text-[14px] text-danger"
            >
              Não foi possível sair agora. Verifique a conexão e tente de novo.
            </p>
          ) : null}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
