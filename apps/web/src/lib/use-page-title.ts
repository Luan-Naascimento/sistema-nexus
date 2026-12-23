import { useEffect } from 'react';

/** Título da aba do navegador (também o que leitores de tela anunciam ao trocar de tela). */
export function usePageTitle(titulo: string): void {
  useEffect(() => {
    document.title = `${titulo} · Sistema Nexus`;
  }, [titulo]);
}
