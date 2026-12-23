import { zodResolver } from '@hookform/resolvers/zod';
import { SENHA_MAX } from '@nexus/shared';
import * as Dialog from '@radix-ui/react-dialog';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { ArrowRight, Clock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { PasswordField } from '@/components/ui/password-field';
import { identify, login } from '../api/auth-api.ts';
import { interpretarFalha } from '../api/login-errors.ts';
import { contaLembrada } from '../api/remembered-accounts.ts';
import { SESSION_QUERY_KEY } from '../api/session.ts';
import { sessionExpiry, useExpiredSession } from '../api/session-expiry.ts';
import { formatarTempo } from '../login/use-countdown.ts';
import { AccountChip } from './account-chip.tsx';
import { type ResultadoTurnstile, TurnstileBox } from './turnstile-box.tsx';

const formSchema = z.object({
  senha: z.string().min(1, 'Informe sua senha.').max(SENHA_MAX, 'Senha muito longa.'),
});
type DadosDoForm = z.infer<typeof formSchema>;

/**
 * Quando a sessão acaba com a pessoa dentro do sistema, pede só a senha por
 * cima da tela atual. Nada do que estava na tela se perde.
 */
export function ExpiredSessionDialog() {
  const sessao = useExpiredSession();
  return (
    <Dialog.Root open={sessao !== null}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/55" />
        <Dialog.Content
          // Só se sai daqui entrando de novo ou trocando de conta.
          onEscapeKeyDown={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
          className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-8 shadow-2xl outline-none max-h-[calc(100dvh-2rem)] overflow-y-auto"
        >
          {sessao ? <Conteudo nome={sessao.usuario.nome} email={sessao.usuario.email} /> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Conteudo({ nome, email }: { nome: string; email: string }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<DadosDoForm>({ resolver: zodResolver(formSchema), defaultValues: { senha: '' } });
  const [verificacao, setVerificacao] = useState<ResultadoTurnstile>({ pronto: false });
  const [novaProva, setNovaProva] = useState(0);
  const [erroGeral, setErroGeral] = useState<string>();

  const reentrar = useMutation({
    mutationFn: async ({ senha, token }: { senha: string; token?: string | undefined }) => {
      const { ticket } = await identify(email, token);
      return login({ ticket, senha, manterConectado: false });
    },
  });

  useEffect(() => setFocus('senha'), [setFocus]);

  const enviar = handleSubmit(async ({ senha }) => {
    if (reentrar.isPending) return;
    setErroGeral(undefined);
    const token = verificacao.token;
    try {
      const session = await reentrar.mutateAsync({ senha, token });
      queryClient.setQueryData(SESSION_QUERY_KEY, session);
      sessionExpiry.clear();
      // O que estava na tela é buscado de novo, já com a sessão nova.
      await queryClient.invalidateQueries();
    } catch (error) {
      if (token) setNovaProva((n) => n + 1);
      const falha = interpretarFalha(error);
      if (falha.tipo === 'credenciais') {
        setError('senha', { type: 'server', message: falha.mensagem });
        setFocus('senha');
      } else if (falha.tipo === 'espera') {
        setErroGeral(
          `Muitas tentativas. Tente de novo em ${formatarTempo(falha.segundos)} ou entre com outra conta.`,
        );
      } else {
        setErroGeral(falha.mensagem);
      }
    }
  });

  const outraConta = () => {
    // O endereço vem do roteador (que inclui busca e âncora), não do `window`.
    const destino = router.state.location.href;
    sessionExpiry.clear();
    // Não deixa dados da conta anterior no cache para a próxima pessoa.
    queryClient.clear();
    queryClient.setQueryData(SESSION_QUERY_KEY, null);
    router.history.push(
      destino === '/entrar' ? '/entrar' : `/entrar?next=${encodeURIComponent(destino)}`,
    );
  };

  const lembrada = contaLembrada(email);

  return (
    <>
      <span
        aria-hidden
        className="grid size-12 place-items-center rounded-card bg-brand-tint text-brand"
      >
        <Clock className="size-6" />
      </span>
      <Dialog.Title className="mt-6 text-[24px] leading-8 font-semibold text-ink">
        Sua sessão expirou
      </Dialog.Title>
      <Dialog.Description className="mt-2 text-[15px] text-muted">
        Por segurança, saímos depois de um tempo sem uso. Digite a senha para continuar de onde
        parou.
      </Dialog.Description>

      <AccountChip className="mt-6" nome={lembrada?.nome ?? nome.split(' ')[0]} email={email} />

      <form noValidate onSubmit={enviar} className="mt-6 flex flex-col gap-4">
        <PasswordField label="Senha" error={errors.senha?.message} {...register('senha')} />
        <TurnstileBox onChange={setVerificacao} resetSignal={novaProva} esconderQuandoVerificado />
        {erroGeral ? (
          <p role="alert" className="text-[13px] text-danger">
            {erroGeral}
          </p>
        ) : null}
        <Button type="submit" loading={reentrar.isPending} disabled={!verificacao.pronto}>
          Continuar <ArrowRight aria-hidden className="size-[18px]" />
        </Button>
      </form>

      <button
        type="button"
        onClick={outraConta}
        className="mt-5 block w-full rounded-sm text-center text-[14px] font-medium text-brand outline-none hover:underline focus-visible:ring-4 focus-visible:ring-brand/16"
      >
        Entrar com outra conta
      </button>
    </>
  );
}
