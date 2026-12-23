import { beforeEach, describe, expect, it } from 'vitest';
import { type AttemptPolicy, createAttemptPolicy, REGRAS } from './attempts.ts';
import { createMemoryCounterStore } from './counter-store.ts';

const CONTA = 'hash-do-email-da-ana';
const IP = '203.0.113.7';

describe('política de tentativas', () => {
  let agora: number;
  let politica: AttemptPolicy;
  const avancar = (segundos: number) => {
    agora += segundos * 1000;
  };
  const falhar = async (vezes: number, conta = CONTA, ip = IP) => {
    let ultimo = { failures: 0, pauseSeconds: 0 };
    for (let i = 0; i < vezes; i++) ultimo = await politica.recordFailure(conta, ip);
    return ultimo;
  };

  beforeEach(() => {
    agora = Date.UTC(2026, 11, 22, 12);
    politica = createAttemptPolicy(createMemoryCounterStore(() => agora));
  });

  it('começa livre e sem Turnstile', async () => {
    expect(await politica.check(CONTA, IP)).toEqual({ blocked: false, captchaRequired: false });
  });

  it('exige Turnstile a partir do 3º erro seguido, sem pausar ainda', async () => {
    await falhar(2);
    expect(await politica.check(CONTA, IP)).toEqual({ blocked: false, captchaRequired: false });
    await falhar(1);
    expect(await politica.check(CONTA, IP)).toEqual({ blocked: false, captchaRequired: true });
  });

  it('o 4º erro ainda não pausa; o 5º pausa por 1 minuto', async () => {
    expect((await falhar(4)).pauseSeconds).toBe(0);
    const quinto = await politica.recordFailure(CONTA, IP);
    expect(quinto).toEqual({ failures: 5, pauseSeconds: 60 });
    expect(await politica.check(CONTA, IP)).toEqual({ blocked: true, retryAfterSeconds: 60 });
  });

  it('a pausa passa sozinha, e o erro seguinte pausa por 5 minutos e depois 15', async () => {
    await falhar(5);
    avancar(60);
    expect(await politica.check(CONTA, IP)).toMatchObject({
      blocked: false,
      captchaRequired: true,
    });

    expect((await politica.recordFailure(CONTA, IP)).pauseSeconds).toBe(300);
    avancar(300);
    expect((await politica.recordFailure(CONTA, IP)).pauseSeconds).toBe(900);
    avancar(900);
    // Do 7º erro em diante a pausa fica em 15 minutos.
    expect((await politica.recordFailure(CONTA, IP)).pauseSeconds).toBe(900);
  });

  it('a pausa informa quantos segundos faltam', async () => {
    await falhar(5);
    avancar(45);
    expect(await politica.check(CONTA, IP)).toEqual({ blocked: true, retryAfterSeconds: 15 });
  });

  it('senha certa zera os erros e a pausa daquela conta neste IP', async () => {
    await falhar(5);
    await politica.recordSuccess(CONTA, IP);
    expect(await politica.check(CONTA, IP)).toEqual({ blocked: false, captchaRequired: false });
  });

  it('os erros são por conta + IP: outro IP e outra conta não herdam a pausa', async () => {
    await falhar(5);
    expect(await politica.check(CONTA, '198.51.100.9')).toMatchObject({ blocked: false });
    expect(await politica.check('outra-conta', IP)).toMatchObject({ blocked: false });
  });

  it('10 erros na conta, vindos de IPs diferentes, exigem Turnstile para todo mundo', async () => {
    for (let i = 0; i < REGRAS.falhasDaContaParaCaptcha; i++) {
      await politica.recordFailure(CONTA, `198.51.100.${i}`);
    }
    // Um IP que nunca errou também passa a precisar do Turnstile.
    expect(await politica.check(CONTA, '192.0.2.50')).toEqual({
      blocked: false,
      captchaRequired: true,
    });
    // E nunca tranca a conta: nada fica bloqueado.
    expect(await politica.check(CONTA, '192.0.2.50')).toMatchObject({ blocked: false });
  });

  it('os erros somem depois de 1 hora sem novas tentativas', async () => {
    await falhar(4);
    avancar(REGRAS.janelaFalhasSegundos + 1);
    expect(await politica.check(CONTA, IP)).toEqual({ blocked: false, captchaRequired: false });
  });

  describe('limite por IP', () => {
    it('identify: libera 30 por minuto e depois informa quanto esperar', async () => {
      for (let i = 0; i < REGRAS.identify.limite; i++) {
        expect(await politica.hitIpLimit('identify', IP)).toEqual({ allowed: true });
      }
      const estourou = await politica.hitIpLimit('identify', IP);
      expect(estourou).toMatchObject({ allowed: false });
      expect(estourou.allowed === false && estourou.retryAfterSeconds).toBeGreaterThan(0);

      avancar(61);
      expect(await politica.hitIpLimit('identify', IP)).toEqual({ allowed: true });
    });

    it('login: libera 20 em 10 minutos; os dois limites e os IPs são independentes', async () => {
      for (let i = 0; i < REGRAS.login.limite; i++) await politica.hitIpLimit('login', IP);
      expect(await politica.hitIpLimit('login', IP)).toMatchObject({ allowed: false });
      expect(await politica.hitIpLimit('identify', IP)).toEqual({ allowed: true });
      expect(await politica.hitIpLimit('login', '198.51.100.9')).toEqual({ allowed: true });
    });
  });
});
