import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiRequestError, apiFetch, onUnauthenticated } from './api';

function responder(status: number, json?: unknown, cabecalhos?: Record<string, string>) {
  const fetchFalso = vi.fn(async () =>
    status === 204
      ? new Response(null, { status })
      : new Response(json === undefined ? 'não é json' : JSON.stringify(json), {
          status,
          headers: { 'content-type': 'application/json', ...cabecalhos },
        }),
  );
  vi.stubGlobal('fetch', fetchFalso);
  return fetchFalso;
}

async function falhaDe(promessa: Promise<unknown>): Promise<ApiRequestError> {
  try {
    await promessa;
  } catch (error) {
    expect(error).toBeInstanceOf(ApiRequestError);
    return error as ApiRequestError;
  }
  throw new Error('A chamada deveria ter falhado');
}

afterEach(() => vi.unstubAllGlobals());

describe('apiFetch', () => {
  it('chama /api com cookies do mesmo site e sem cabeçalho de CSRF em leituras', async () => {
    const fetchFalso = responder(200, { ok: true });
    await apiFetch('/auth/session');
    const [url, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/auth/session');
    expect(init.method).toBe('GET');
    expect(init.credentials).toBe('same-origin');
    const cabecalhos = new Headers(init.headers);
    expect(cabecalhos.has('x-nexus-csrf')).toBe(false);
    expect(cabecalhos.has('content-type')).toBe(false);
    expect(init.body).toBeUndefined();
  });

  it('em POST manda o cabeçalho de CSRF e o corpo em JSON', async () => {
    const fetchFalso = responder(200, {});
    await apiFetch('/auth/login', { method: 'POST', body: { senha: 'x' } });
    const [, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    const cabecalhos = new Headers(init.headers);
    expect(cabecalhos.get('x-nexus-csrf')).toBe('1');
    expect(cabecalhos.get('content-type')).toBe('application/json');
    expect(init.body).toBe('{"senha":"x"}');
  });

  it('em POST sem corpo não declara content-type', async () => {
    const fetchFalso = responder(204);
    await apiFetch('/auth/logout', { method: 'POST' });
    const [, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    const cabecalhos = new Headers(init.headers);
    expect(cabecalhos.get('x-nexus-csrf')).toBe('1');
    expect(cabecalhos.has('content-type')).toBe(false);
  });

  it('204 devolve undefined', async () => {
    responder(204);
    await expect(apiFetch('/auth/logout', { method: 'POST' })).resolves.toBeUndefined();
  });

  it('valida a resposta de sucesso com o schema', async () => {
    responder(200, { nome: 'Ana' });
    await expect(apiFetch('/x', { schema: z.object({ nome: z.string() }) })).resolves.toEqual({
      nome: 'Ana',
    });
  });

  it('resposta fora do formato esperado vira erro inesperado, sem vazar o conteúdo', async () => {
    responder(200, { nome: 42 });
    const erro = await falhaDe(apiFetch('/x', { schema: z.object({ nome: z.string() }) }));
    expect(erro.code).toBe('UNEXPECTED');
    expect(erro.message).toBe('Algo deu errado. Tente novamente em instantes.');
  });

  it('lê o erro padronizado da API', async () => {
    responder(
      401,
      {
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Senha incorreta. Confira e tente de novo.',
          captchaRequired: true,
          requestId: 'req-1',
        },
      },
      {},
    );
    const erro = await falhaDe(apiFetch('/auth/login', { method: 'POST', body: {} }));
    expect(erro.status).toBe(401);
    expect(erro.code).toBe('INVALID_CREDENTIALS');
    expect(erro.message).toBe('Senha incorreta. Confira e tente de novo.');
    expect(erro.captchaRequired).toBe(true);
    expect(erro.requestId).toBe('req-1');
  });

  it('guarda quantos segundos esperar quando a API pede pausa', async () => {
    responder(429, {
      error: { code: 'RATE_LIMITED', message: 'Muitas tentativas.', retryAfterSeconds: 60 },
    });
    const erro = await falhaDe(apiFetch('/auth/login', { method: 'POST', body: {} }));
    expect(erro.code).toBe('RATE_LIMITED');
    expect(erro.retryAfterSeconds).toBe(60);
    expect(erro.captchaRequired).toBe(false);
  });

  it('erro de servidor sem corpo conhecido mostra mensagem genérica (nunca o texto cru)', async () => {
    responder(502);
    const erro = await falhaDe(apiFetch('/x'));
    expect(erro.status).toBe(502);
    expect(erro.code).toBe('SERVICE_UNAVAILABLE');
    expect(erro.message).toBe('Algo deu errado. Tente novamente em instantes.');
  });

  it('falha de rede vira NETWORK com mensagem em português', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    );
    const erro = await falhaDe(apiFetch('/x'));
    expect(erro.code).toBe('NETWORK');
    expect(erro.status).toBe(0);
    expect(erro.message).toContain('conectar');
  });

  it('cancelamento do próprio código não é tratado como falha de rede', async () => {
    const controlador = new AbortController();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        controlador.abort();
        throw new DOMException('Aborted', 'AbortError');
      }),
    );
    await expect(apiFetch('/x', { signal: controlador.signal })).rejects.toMatchObject({
      name: 'AbortError',
    });
  });
});

describe('onUnauthenticated', () => {
  const sessaoExpirada = {
    error: { code: 'UNAUTHENTICATED', message: 'Sua sessão expirou.' },
  };

  it('avisa quando uma chamada de dados volta 401', async () => {
    responder(401, sessaoExpirada);
    const ouvinte = vi.fn();
    const parar = onUnauthenticated(ouvinte);
    await falhaDe(apiFetch('/alunos'));
    expect(ouvinte).toHaveBeenCalledTimes(1);
    parar();
  });

  it('não avisa nas chamadas de /auth, onde o 401 é parte do fluxo', async () => {
    responder(401, sessaoExpirada);
    const ouvinte = vi.fn();
    const parar = onUnauthenticated(ouvinte);
    await falhaDe(apiFetch('/auth/session'));
    expect(ouvinte).not.toHaveBeenCalled();
    parar();
  });

  it('não avisa em 401 de credenciais nem em outros erros', async () => {
    responder(403, { error: { code: 'FORBIDDEN', message: 'Sem permissão.' } });
    const ouvinte = vi.fn();
    const parar = onUnauthenticated(ouvinte);
    await falhaDe(apiFetch('/usuarios'));
    expect(ouvinte).not.toHaveBeenCalled();
    parar();
  });

  it('para de avisar depois de cancelar a inscrição', async () => {
    responder(401, sessaoExpirada);
    const ouvinte = vi.fn();
    onUnauthenticated(ouvinte)();
    await falhaDe(apiFetch('/alunos'));
    expect(ouvinte).not.toHaveBeenCalled();
  });
});
