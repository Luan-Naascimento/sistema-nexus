import { ArrowRight, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { AuthLayout } from '@/features/auth/layout/auth-layout';

/** Prévia só de desenvolvimento do layout de autenticação, com um formulário de exemplo. */
export function GalleryLayoutPage() {
  return (
    <AuthLayout>
      <h1 className="text-[28px] leading-9 font-semibold text-ink">Acesse sua conta</h1>
      <p className="mt-2 text-[15px] text-muted">Entre com o e-mail cadastrado no Sistema Nexus.</p>
      <form className="mt-8 flex flex-col gap-6" onSubmit={(e) => e.preventDefault()}>
        <TextField
          label="E-mail"
          type="email"
          placeholder="voce@academia.com.br"
          leading={<Mail className="size-[18px]" />}
        />
        <Button type="submit">
          Continuar <ArrowRight aria-hidden className="size-[18px]" />
        </Button>
      </form>
    </AuthLayout>
  );
}
