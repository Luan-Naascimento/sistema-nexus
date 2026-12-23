import { useEffect, useState } from 'react';

/** Contagem regressiva em segundos, calculada pelo relógio (não perde tempo se a aba ficar em segundo plano). */
export function useCountdown(totalSegundos: number): { restante: number; decorrido: number } {
  const [fim] = useState(() => Date.now() + totalSegundos * 1000);
  const [agora, setAgora] = useState(() => Date.now());

  useEffect(() => {
    if (Date.now() >= fim) return;
    const id = window.setInterval(() => {
      const atual = Date.now();
      setAgora(atual);
      if (atual >= fim) window.clearInterval(id);
    }, 1000);
    return () => window.clearInterval(id);
  }, [fim]);

  const restante = Math.max(0, Math.ceil((fim - agora) / 1000));
  return { restante, decorrido: Math.min(1, 1 - restante / Math.max(totalSegundos, 1)) };
}

export function formatarTempo(segundos: number): string {
  const minutos = Math.floor(segundos / 60);
  const resto = segundos % 60;
  return `${String(minutos).padStart(2, '0')}:${String(resto).padStart(2, '0')}`;
}
