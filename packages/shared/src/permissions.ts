import { z } from 'zod';

export const PAPEIS = ['dono', 'gerente'] as const;
export const papelSchema = z.enum(PAPEIS);
export type Papel = z.infer<typeof papelSchema>;

/** Rótulos para a interface. */
export const PAPEL_ROTULO: Record<Papel, string> = {
  dono: 'Administrador',
  gerente: 'Gerente',
};

export const PERMISSOES = [
  'inicio:ver',
  'alunos:ver',
  'financeiro:ver',
  'acessos:ver',
  'comercial:ver',
  'produtos:ver',
  'usuarios:gerenciar',
] as const;
export type Permissao = (typeof PERMISSOES)[number];

const VER = PERMISSOES.filter((p) => p.endsWith(':ver'));

/**
 * O que cada papel pode fazer. O dono faz tudo; o gerente vê todos os painéis
 * mas não gerencia usuários. A API confere isso em toda rota; a interface usa
 * a mesma lista só para esconder o que a pessoa não pode usar.
 */
const PERMISSOES_POR_PAPEL: Record<Papel, readonly Permissao[]> = {
  dono: PERMISSOES,
  gerente: VER,
};

export function permissoesDoPapel(papel: Papel): readonly Permissao[] {
  return PERMISSOES_POR_PAPEL[papel];
}

export function papelTemPermissao(papel: Papel, permissao: Permissao): boolean {
  return PERMISSOES_POR_PAPEL[papel].includes(permissao);
}
