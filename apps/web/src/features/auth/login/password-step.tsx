import { zodResolver } from '@hookform/resolvers/zod';
import { SENHA_MAX, type Session } from '@nexus/shared';
import { useMutation } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { PasswordField } from '@/components/ui/password-field';
import { login } from '../api/auth-api.ts';
import { interpretarFalha } from '../api/login-errors.ts';
import { contaLembrada, esquecerConta, lembrarConta } from '../api/remembered-accounts.ts';
import { AccountChip } from '../components/account-chip.tsx';
import { StepHeader } from '../components/step-header.tsx';
import { type ResultadoTurnstile, TurnstileBox } from '../components/turnstile-box.tsx';
import { VerificationBox } from '../components/verification-box.tsx';

const formSchema = z.object({
  senha: z.string().min(1, 'Informe sua senha.').max(SENHA_MAX, 'Senha muito longa.'),
  manterConectado: z.boolean(),
});
type DadosDoForm = z.infer<typeof formSchema>;

export interface PasswordStepProps {
  email: string;
  ticket: string;
  onVoltar: () => void;
  onAutenticado: (session: Session) => void;
  onEspera: (segundos: number) => void;
  onRecomecar: (mensagem: string) => void;
}

export function PasswordStep({
  email,
  ticket,
  onVoltar,
  onAutenticado,
  onEspera,
  onRecomecar,
}: PasswordStepProps) {
  const lembrada = contaLembrada(email);
  const {
    register,
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<DadosDoForm>({
    resolver: zodResolver(formSchema),
    defaultValues: { senha: '', manterConectado: false },
  });
  const [exigirTurnstile, setExigirTurnstile] = useState(false);
  const [verificacao, setVerificacao] = useState<ResultadoTurnstile>({ pronto: true });
  const [novaProva, setNovaProva] = useState(0);
  const [erroGeral, setErroGeral] = useState<string>();
  const entrar = useMutation({ mutationFn: login });

  useEffect(() => setFocus('senha'), [setFocus]);

  const enviar = handleSubmit(async ({ senha, manterConectado }) => {
    if (entrar.isPending) return;
    setErroGeral(undefined);
    const token = exigirTurnstile ? verificacao.token : undefined;
    try {
      const session = await entrar.mutateAsync({
        ticket,
        senha,
        manterConectado,
        ...(token ? { turnstileToken: token } : {}),
      });
      // Só lembra a conta em quem marcou "Manter conectado": é o sinal de aparelho pessoal.
      if (manterConectado) {
        lembrarConta({
          email: session.usuario.email,
          nome: session.usuario.nome.split(' ')[0] ?? session.usuario.nome,
        });
      }
      onAutenticado(session);
    } catch (error) {
      if (token) setNovaProva((n) => n + 1);
      const falha = interpretarFalha(error);
      switch (falha.tipo) {
        case 'credenciais':
          setError('senha', { type: 'server', message: falha.mensagem });
          setFocus('senha');
          if (falha.exigirTurnstile) {
            setExigirTurnstile(true);
            setVerificacao({ pronto: false });
          }
          return;
        case 'espera':
          onEspera(falha.segundos);
          return;
        case 'turnstile':
          setExigirTurnstile(true);
          setVerificacao({ pronto: false });
          setErroGeral(falha.mensagem);
          return;
        case 'recomecar':
          onRecomecar(falha.mensagem);
          return;
        default:
          setErroGeral(falha.mensagem);
      }
    }
  });

  return (
    <>
      <StepHeader passo={2} />
      <h1 className="mt-5 text-[28px] leading-9 font-semibold text-ink">Digite sua senha</h1>
      <p className="mt-2 text-[15px] text-muted">Confirme que é você para entrar no painel.</p>

      <AccountChip
        className="mt-6"
        nome={lembrada?.nome}
        email={email}
        action={
          <button
            type="button"
            onClick={() => {
              esquecerConta(email);
              onVoltar();
            }}
            className="rounded-sm px-1 text-[13px] font-medium text-brand outline-none hover:underline focus-visible:ring-4 focus-visible:ring-brand/16"
          >
            Não é você?
          </button>
        }
      />

      <form noValidate onSubmit={enviar} className="mt-6 flex flex-col gap-4">
        <PasswordField label="Senha" error={errors.senha?.message} {...register('senha')} />

        <div className="flex items-center justify-between gap-4">
          <Controller
            control={control}
            name="manterConectado"
            render={({ field }) => (
              <Checkbox
                label="Manter conectado"
                checked={field.value}
                onCheckedChange={(valor) => field.onChange(valor === true)}
                onBlur={field.onBlur}
                ref={field.ref}
              />
            )}
          />
          <Link
            to="/esqueci-minha-senha"
            className="rounded-sm text-[14px] font-medium text-brand outline-none hover:underline focus-visible:ring-4 focus-visible:ring-brand/16"
          >
            Esqueci minha senha
          </Link>
        </div>

        {exigirTurnstile ? (
          <TurnstileBox onChange={setVerificacao} resetSignal={novaProva} />
        ) : (
          <VerificationBox estado="verificado" />
        )}

        {erroGeral ? (
          <p role="alert" className="text-[13px] text-danger">
            {erroGeral}
          </p>
        ) : null}

        <Button type="submit" loading={entrar.isPending} disabled={!verificacao.pronto}>
          Entrar <ArrowRight aria-hidden className="size-[18px]" />
        </Button>
      </form>
    </>
  );
}
