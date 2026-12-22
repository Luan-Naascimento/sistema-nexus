import { Eye, Mail } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { TextField } from '@/components/ui/text-field';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

/** Galeria só de desenvolvimento: serve para comparar os componentes com o Figma. */
export function GalleryPage() {
  const [loading, setLoading] = useState(false);

  return (
    <main className="mx-auto flex max-w-[400px] flex-col gap-10 px-6 py-12">
      <h1 className="text-[22px] font-semibold text-ink">Componentes</h1>

      <Section title="Botões">
        <Button>Continuar</Button>
        <Button variant="secondary">Voltar</Button>
        <Button loading={loading} onClick={() => setLoading((v) => !v)}>
          {loading ? 'Entrando…' : 'Alternar carregamento'}
        </Button>
        <Button disabled>Desabilitado</Button>
      </Section>

      <Section title="Campos">
        <TextField
          label="E-mail"
          placeholder="voce@academia.com.br"
          leading={<Mail className="size-[18px]" />}
        />
        <TextField
          label="Senha"
          type="password"
          defaultValue="senhaerrada"
          error="Senha incorreta. Confira e tente de novo."
          trailing={<Eye aria-hidden className="size-[18px] text-muted" />}
        />
        <TextField label="Nome" hint="Como aparece para os alunos." />
      </Section>

      <Section title="Caixa de seleção">
        <Checkbox label="Manter conectado" />
        <Checkbox label="Marcada" defaultChecked />
      </Section>
    </main>
  );
}
