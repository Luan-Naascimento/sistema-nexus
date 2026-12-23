import type { Permissao } from '@nexus/shared';
import {
  ChartNoAxesColumn,
  ClipboardList,
  CreditCard,
  Dumbbell,
  LogIn,
  type LucideIcon,
  MessageSquare,
  ShoppingCart,
  SlidersHorizontal,
  Star,
} from 'lucide-react';

export interface Grupo {
  id: string;
  rotulo: string;
  icone: LucideIcon;
  permissao: Permissao;
  filhos: readonly string[];
}

export interface Menu {
  rotulo: string;
  icone: LucideIcon;
  permissao: Permissao;
}

/** Grupos que abrem e fecham. Tudo é "Em breve" até as telas existirem. */
export const GRUPOS: readonly Grupo[] = [
  {
    id: 'favoritos',
    rotulo: 'Favoritos',
    icone: Star,
    permissao: 'inicio:ver',
    filhos: ['Despesas', 'Receber mensalidade', 'Cadastro de aluno', 'Gerenciar favoritos'],
  },
  {
    id: 'administrativo',
    rotulo: 'Administrativo',
    icone: SlidersHorizontal,
    permissao: 'usuarios:gerenciar',
    filhos: [
      'Usuários',
      'Cadastro de usuário',
      'Perfis de acesso',
      'Planos e modalidades',
      'Turmas',
    ],
  },
];

export const MENUS: readonly Menu[] = [
  { rotulo: 'Financeiro', icone: CreditCard, permissao: 'financeiro:ver' },
  { rotulo: 'Relacionamento', icone: MessageSquare, permissao: 'comercial:ver' },
  { rotulo: 'Acessos', icone: LogIn, permissao: 'acessos:ver' },
  { rotulo: 'Vendas', icone: ShoppingCart, permissao: 'comercial:ver' },
  { rotulo: 'Treinos', icone: Dumbbell, permissao: 'inicio:ver' },
  { rotulo: 'Avaliações', icone: ClipboardList, permissao: 'inicio:ver' },
  { rotulo: 'Relatórios', icone: ChartNoAxesColumn, permissao: 'inicio:ver' },
];
