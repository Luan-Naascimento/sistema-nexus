import { describe, expect, it } from 'vitest';
import { createTicketSigner, TICKET_TTL_SECONDS } from './ticket.ts';

const SEGREDO = 'segredo-de-teste-com-mais-de-32-caracteres';
const T0 = Date.UTC(2026, 11, 22, 12, 0, 0);

function setup() {
  let agora = T0;
  const signer = createTicketSigner(SEGREDO, () => agora);
  return { signer, avancar: (segundos: number) => (agora += segundos * 1000) };
}

describe('TicketSigner', () => {
  it('devolve o e-mail de um bilhete válido', () => {
    const { signer } = setup();
    expect(signer.verify(signer.sign('ana@academia.com'))).toBe('ana@academia.com');
  });

  it('vale por 5 minutos e vence no último segundo', () => {
    const { signer, avancar } = setup();
    const ticket = signer.sign('ana@academia.com');
    avancar(TICKET_TTL_SECONDS - 1);
    expect(signer.verify(ticket)).toBe('ana@academia.com');
    avancar(1);
    expect(signer.verify(ticket)).toBeNull();
  });

  it('recusa bilhete adulterado (corpo trocado, assinatura mantida)', () => {
    const { signer } = setup();
    const [, assinatura] = signer.sign('ana@academia.com').split('.');
    const outro = signer.sign('bia@academia.com').split('.')[0];
    expect(signer.verify(`${outro}.${assinatura}`)).toBeNull();
  });

  it('recusa bilhete assinado com outro segredo', () => {
    const { signer } = setup();
    const estranho = createTicketSigner('outro-segredo-totalmente-diferente-123456', () => T0);
    expect(signer.verify(estranho.sign('ana@academia.com'))).toBeNull();
  });

  it.each(['', '.', 'a.b.c', 'sem-ponto', 'corpo.', '.assinatura', '🙂.🙂'])(
    'recusa lixo sem lançar erro: %j',
    (lixo) => {
      const { signer } = setup();
      expect(signer.verify(lixo)).toBeNull();
    },
  );

  it('dois bilhetes do mesmo e-mail são diferentes', () => {
    const { signer } = setup();
    expect(signer.sign('ana@academia.com')).not.toBe(signer.sign('ana@academia.com'));
  });

  it('o bilhete não expõe nada além do e-mail e do prazo', () => {
    const { signer } = setup();
    const corpo = signer.sign('ana@academia.com').split('.')[0] ?? '';
    const dados = JSON.parse(Buffer.from(corpo, 'base64url').toString());
    expect(Object.keys(dados).sort()).toEqual(['e', 'n', 'x']);
  });
});
