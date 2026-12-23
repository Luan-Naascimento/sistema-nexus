import { emailSchema } from '@nexus/shared';
import { z } from 'zod';

const CHAVE = 'nexus.contas';
const MAXIMO = 5;

const contaSchema = z.object({ email: emailSchema, nome: z.string().min(1).max(120) });
const contasSchema = z.array(contaSchema);

export type ContaLembrada = z.infer<typeof contaSchema>;

function ler(): ContaLembrada[] {
  try {
    const bruto = window.localStorage.getItem(CHAVE);
    if (!bruto) return [];
    const resultado = contasSchema.safeParse(JSON.parse(bruto));
    return resultado.success ? resultado.data.slice(0, MAXIMO) : [];
  } catch {
    // Armazenamento bloqueado ou conteúdo corrompido: é como se não houvesse contas.
    return [];
  }
}

function gravar(contas: ContaLembrada[]): void {
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify(contas.slice(0, MAXIMO)));
  } catch {
    // Sem espaço ou bloqueado: lembrar contas é só uma comodidade.
  }
}

/** Mais recente primeiro. */
export function contasLembradas(): ContaLembrada[] {
  return ler();
}

export function contaLembrada(email: string): ContaLembrada | undefined {
  return ler().find((conta) => conta.email === email);
}

export function lembrarConta(conta: ContaLembrada): void {
  gravar([conta, ...ler().filter((c) => c.email !== conta.email)]);
}

export function esquecerConta(email: string): void {
  gravar(ler().filter((c) => c.email !== email));
}
