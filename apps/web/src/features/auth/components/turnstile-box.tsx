import { useCallback, useEffect, useRef, useState } from 'react';
import { type EstadoVerificacao, VerificationBox } from './verification-box.tsx';

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

interface TurnstileApi {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      appearance: 'interaction-only';
      callback: (token: string) => void;
      'expired-callback': () => void;
      'error-callback': () => void;
    },
  ): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<TurnstileApi> | undefined;

function carregarTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () =>
      window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile ausente'));
    script.onerror = () => reject(new Error('Falha ao carregar o Turnstile'));
    document.head.append(script);
  }).catch((error: unknown) => {
    scriptPromise = undefined; // permite tentar de novo
    throw error;
  });
  return scriptPromise;
}

export interface ResultadoTurnstile {
  /** Pode seguir: o Turnstile foi resolvido, ou não é exigido (desenvolvimento). */
  pronto: boolean;
  /** Prova a enviar à API. Vale uma única vez. */
  token?: string;
}

export interface TurnstileBoxProps {
  onChange: (resultado: ResultadoTurnstile) => void;
  /** Aumente este número para pedir uma prova nova (a anterior já foi gasta). */
  resetSignal?: number;
  /** Chave pública do site. Padrão: `VITE_TURNSTILE_SITE_KEY`. */
  siteKey?: string | undefined;
  /** Some da tela enquanto estiver tudo certo (usado dentro do aviso de sessão expirada). */
  esconderQuandoVerificado?: boolean;
  className?: string;
}

/**
 * Turnstile em modo "só interage se precisar" dentro da caixa do desenho.
 * Sem chave, em desenvolvimento a caixa já aparece como verificada (a API local
 * também não exige); em produção sem chave ela avisa que a verificação não está disponível.
 */
export function TurnstileBox({
  onChange,
  resetSignal = 0,
  siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY,
  esconderQuandoVerificado = false,
  className,
}: TurnstileBoxProps) {
  const semChave = !siteKey;
  const [estado, setEstado] = useState<EstadoVerificacao>(
    semChave ? (import.meta.env.PROD ? 'indisponivel' : 'verificado') : 'verificando',
  );
  const [tentativa, setTentativa] = useState(0);
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const avisar = useRef(onChange);
  useEffect(() => {
    avisar.current = onChange;
  }, [onChange]);

  // Sem chave não há o que carregar: só informa o estado.
  useEffect(() => {
    if (siteKey) return;
    avisar.current({ pronto: !import.meta.env.PROD });
  }, [siteKey]);

  // Com chave: carrega o script e desenha o widget.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `tentativa` reinicia o widget de propósito.
  useEffect(() => {
    if (!siteKey) return;
    let ativo = true;
    setEstado('verificando');
    avisar.current({ pronto: false });

    carregarTurnstile()
      .then((api) => {
        if (!ativo || !container.current) return;
        widgetId.current = api.render(container.current, {
          sitekey: siteKey,
          appearance: 'interaction-only',
          callback: (token) => {
            setEstado('verificado');
            avisar.current({ pronto: true, token });
          },
          'expired-callback': () => {
            setEstado('verificando');
            avisar.current({ pronto: false });
          },
          'error-callback': () => {
            setEstado('falhou');
            avisar.current({ pronto: false });
          },
        });
      })
      .catch(() => {
        if (!ativo) return;
        setEstado('falhou');
        avisar.current({ pronto: false });
      });

    return () => {
      ativo = false;
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = undefined;
    };
  }, [siteKey, tentativa]);

  // Pedido de prova nova (a anterior foi gasta ou recusada).
  const primeiraVez = useRef(true);
  useEffect(() => {
    if (primeiraVez.current) {
      primeiraVez.current = false;
      return;
    }
    if (resetSignal === 0 || !siteKey) return;
    if (widgetId.current) {
      setEstado('verificando');
      avisar.current({ pronto: false });
      window.turnstile?.reset(widgetId.current);
    }
  }, [resetSignal, siteKey]);

  const tentarDeNovo = useCallback(() => setTentativa((n) => n + 1), []);
  const visivel = !(esconderQuandoVerificado && estado === 'verificado');

  return (
    <div className={className}>
      {visivel ? <VerificationBox estado={estado} onRetry={tentarDeNovo} /> : null}
      <div ref={container} />
    </div>
  );
}
