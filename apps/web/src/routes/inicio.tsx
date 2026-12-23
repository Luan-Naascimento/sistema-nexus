import { useSession } from '@/features/auth/api/session';
import { usePageTitle } from '@/lib/use-page-title';

function dataPorExtenso(data: Date): string {
  const texto = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(data);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Início: por enquanto só a moldura. Os indicadores chegam na etapa do dashboard. */
export function InicioPage() {
  usePageTitle('Início');
  const { data: session } = useSession();
  const primeiroNome = session?.usuario.nome.split(' ')[0];

  return (
    <>
      <h1 className="text-[26px] leading-8 font-semibold text-ink">Dashboard</h1>
      <p className="mt-1 text-[14px] text-muted">{dataPorExtenso(new Date())}</p>

      <section
        aria-labelledby="boas-vindas"
        className="mt-8 rounded-card border border-line bg-white p-8"
      >
        <h2 id="boas-vindas" className="text-[18px] font-semibold text-ink">
          {primeiroNome ? `Olá, ${primeiroNome}` : 'Olá'}
        </h2>
        <p className="mt-2 max-w-[560px] text-[15px] text-muted">
          Você entrou no Sistema Nexus. Os indicadores do Início — resumo do dia, alunos ativos,
          pendências e planos — serão exibidos aqui na próxima etapa.
        </p>
      </section>
    </>
  );
}
