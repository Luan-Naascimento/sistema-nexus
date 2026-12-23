import { describe, expect, it, vi } from 'vitest';
import { createTurnstileVerifier, disabledCaptcha } from './captcha.ts';

const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json' } });

describe('Turnstile', () => {
  it('aprova quando a Cloudflare responde success: true e envia segredo, token e IP', async () => {
    const fetchFalso = vi.fn(async () => resposta({ success: true }));
    const verifier = createTurnstileVerifier('segredo', fetchFalso as unknown as typeof fetch);

    expect(await verifier.verify('token-bom', '203.0.113.7')).toBe(true);

    const [url, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    const corpo = init.body as URLSearchParams;
    expect(corpo.get('secret')).toBe('segredo');
    expect(corpo.get('response')).toBe('token-bom');
    expect(corpo.get('remoteip')).toBe('203.0.113.7');
  });

  it('recusa sem chamar a rede quando não há token', async () => {
    const fetchFalso = vi.fn();
    const verifier = createTurnstileVerifier('segredo', fetchFalso as unknown as typeof fetch);
    expect(await verifier.verify(undefined, '1.1.1.1')).toBe(false);
    expect(await verifier.verify('', '1.1.1.1')).toBe(false);
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it.each([
    [
      'success: false',
      () => resposta({ success: false, 'error-codes': ['invalid-input-response'] }),
    ],
    ['HTTP 500', () => resposta({ success: true }, 500)],
    ['resposta sem success', () => resposta({ ok: true })],
    ['success como texto', () => resposta({ success: 'true' })],
    ['corpo que não é JSON', () => new Response('<html>', { status: 200 })],
    ['erro de rede', () => Promise.reject(new Error('sem rede'))],
  ])('na dúvida, recusa: %s', async (_nome, fabricar) => {
    const verifier = createTurnstileVerifier('segredo', (async () =>
      fabricar()) as unknown as typeof fetch);
    expect(await verifier.verify('token', '1.1.1.1')).toBe(false);
  });

  it('o verificador desligado aprova tudo e se declara desligado', async () => {
    expect(disabledCaptcha.enabled).toBe(false);
    expect(await disabledCaptcha.verify(undefined, '1.1.1.1')).toBe(true);
    expect(createTurnstileVerifier('s').enabled).toBe(true);
  });
});
