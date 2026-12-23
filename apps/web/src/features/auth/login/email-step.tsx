import { zodResolver } from '@hookform/resolvers/zod';
import { emailSchema } from '@nexus/shared';
import { useMutation } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Mail } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { identify } from '../api/auth-api.ts';
import { interpretarFalha } from '../api/login-errors.ts';
import { StepHeader } from '../components/step-header.tsx';
import { type ResultadoTurnstile, TurnstileBox } from '../components/turnstile-box.tsx';

const formSchema = z.object({ email: emailSchema });
type EntradaDoForm = z.input<typeof formSchema>;
type SaidaDoForm = z.output<typeof formSchema>;

export interface EmailStepProps {
  emailInicial: string;
  /** Mensagem vinda de um passo anterior (por exemplo, "a verificação expirou"). */
  aviso?: string | undefined;
  onIdentificado: (dados: { email: string; ticket: string }) => void;
  onEspera: (dados: { email: string; segundos: number }) => void;
}

export function EmailStep({ emailInicial, aviso, onIdentificado, onEspera }: EmailStepProps) {
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm<EntradaDoForm, unknown, SaidaDoForm>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: emailInicial },
  });
  const [verificacao, setVerificacao] = useState<ResultadoTurnstile>({ pronto: false });
  const [novaProva, setNovaProva] = useState(0);
  const [erroGeral, setErroGeral] = useState<string>();
  const identificar = useMutation({
    mutationFn: (dados: { email: string; token?: string | undefined }) =>
      identify(dados.email, dados.token),
  });

  useEffect(() => setFocus('email'), [setFocus]);

  const enviar = handleSubmit(async ({ email }) => {
    if (identificar.isPending) return;
    setErroGeral(undefined);
    const token = verificacao.token;
    try {
      const { ticket } = await identificar.mutateAsync({ email, token });
      onIdentificado({ email, ticket });
    } catch (error) {
      // A prova do Turnstile vale uma vez só: depois de usada, pede outra.
      if (token) setNovaProva((n) => n + 1);
      const falha = interpretarFalha(error);
      if (falha.tipo === 'espera') {
        onEspera({ email, segundos: falha.segundos });
        return;
      }
      setErroGeral('mensagem' in falha ? falha.mensagem : 'Algo deu errado. Tente novamente.');
    }
  });

  return (
    <>
      <StepHeader passo={1} />
      <h1 className="mt-5 text-[28px] leading-9 font-semibold text-ink">Acesse sua conta</h1>
      <p className="mt-2 text-[15px] text-muted">Entre com o e-mail cadastrado no Sistema Nexus.</p>

      {aviso ? (
        <p
          role="status"
          className="mt-4 rounded-control bg-brand-tint px-3.5 py-3 text-[14px] text-ink"
        >
          {aviso}
        </p>
      ) : null}

      <form noValidate onSubmit={enviar} className="mt-8 flex flex-col gap-4">
        <TextField
          label="E-mail"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="voce@academia.com.br"
          leading={<Mail className="size-[18px]" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <TurnstileBox onChange={setVerificacao} resetSignal={novaProva} />

        {erroGeral ? (
          <p role="alert" className="text-[13px] text-danger">
            {erroGeral}
          </p>
        ) : null}

        <Button type="submit" loading={identificar.isPending} disabled={!verificacao.pronto}>
          Continuar <ArrowRight aria-hidden className="size-[18px]" />
        </Button>
      </form>

      <p className="mt-6 text-center text-[14px] text-muted">
        Ainda não tem conta?{' '}
        <Link
          to="/criar-conta"
          className="rounded-sm font-medium text-brand outline-none hover:underline focus-visible:ring-4 focus-visible:ring-brand/16"
        >
          Crie agora mesmo
        </Link>
      </p>
    </>
  );
}
