import type { Session } from '@nexus/shared';
import { useState } from 'react';
import { contasLembradas } from '../api/remembered-accounts.ts';
import { EmailStep } from './email-step.tsx';
import { PasswordStep } from './password-step.tsx';
import { WaitScreen } from './wait-screen.tsx';

type Etapa =
  | { nome: 'email'; email: string; aviso?: string }
  | { nome: 'senha'; email: string; ticket: string }
  | { nome: 'espera'; email: string; segundos: number };

/**
 * Entrada em dois passos (e-mail, depois senha) mais a tela de espera.
 * O bilhete do passo 1 fica só na memória desta tela: não vai para a URL nem para o armazenamento.
 */
export function LoginFlow({ onAutenticado }: { onAutenticado: (session: Session) => void }) {
  const [etapa, setEtapa] = useState<Etapa>(() => ({
    nome: 'email',
    email: contasLembradas()[0]?.email ?? '',
  }));

  switch (etapa.nome) {
    case 'email':
      return (
        <EmailStep
          key={`${etapa.email}|${etapa.aviso ?? ''}`}
          emailInicial={etapa.email}
          aviso={etapa.aviso}
          onIdentificado={({ email, ticket }) => setEtapa({ nome: 'senha', email, ticket })}
          onEspera={({ email, segundos }) => setEtapa({ nome: 'espera', email, segundos })}
        />
      );
    case 'senha':
      return (
        <PasswordStep
          email={etapa.email}
          ticket={etapa.ticket}
          onVoltar={() => setEtapa({ nome: 'email', email: '' })}
          onAutenticado={onAutenticado}
          onEspera={(segundos) => setEtapa({ nome: 'espera', email: etapa.email, segundos })}
          onRecomecar={(aviso) => setEtapa({ nome: 'email', email: etapa.email, aviso })}
        />
      );
    case 'espera':
      return (
        <WaitScreen
          segundos={etapa.segundos}
          onVoltar={() => setEtapa({ nome: 'email', email: etapa.email })}
        />
      );
  }
}
