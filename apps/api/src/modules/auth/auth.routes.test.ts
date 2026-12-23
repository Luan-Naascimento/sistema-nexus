import { createHash } from 'node:crypto';
import { CSRF_HEADER, type Session } from '@nexus/shared';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../../app.ts';
import { loadEnv } from '../../config/env.ts';
import { eventosAuditoria, sessoes, usuarios, vinculos } from '../../db/schema/index.ts';
import { criarAcademia, criarConta } from '../../db/seed.ts';
import type { Database } from '../../db/types.ts';
import { createTestDb } from '../../test/test-db.ts';
import type { CaptchaVerifier } from './captcha.ts';
import { createMemoryCounterStore } from './counter-store.ts';
import { createPasswordHasher } from './password.ts';

const ORIGEM = 'http://localhost:5173';
const IP = '203.0.113.7';
const SENHA = 'Senha-Forte-123';
const T0 = Date.UTC(2026, 11, 22, 12);
const HORA = 3600;
const DIA = 24 * HORA;

// Parâmetros baratos: os testes não precisam de 19 MiB por senha.
const hasher = createPasswordHasher({ memoryCost: 8, timeCost: 1, parallelism: 1 });
const captchaFalso: CaptchaVerifier = { enabled: true, verify: async (token) => token === 'ok' };

const EMAILS = {
  dono: 'dono@teste.com',
  gerente: 'gerente@teste.com',
  inativo: 'inativo@teste.com',
  semVinculo: 'sem-vinculo@teste.com',
  inexistente: 'fantasma@teste.com',
} as const;

let db: Database;
let fecharBanco: () => Promise<void>;
let academiaId: string;

async function semear() {
  const academia = await criarAcademia(db, 'Academia Teste');
  academiaId = academia.id;
  const base = { senha: SENHA, academiaId };
  await criarConta(db, hasher, { ...base, email: EMAILS.dono, nome: 'Dora Dona', papel: 'dono' });
  await criarConta(db, hasher, {
    ...base,
    email: EMAILS.gerente,
    nome: 'Gil Gerente',
    papel: 'gerente',
  });
  await criarConta(db, hasher, {
    ...base,
    email: EMAILS.inativo,
    nome: 'Ivo Inativo',
    papel: 'gerente',
    ativo: false,
  });
  await criarConta(db, hasher, { senha: SENHA, email: EMAILS.semVinculo, nome: 'Sol Sem Vínculo' });
}

beforeAll(async () => {
  ({ db, close: fecharBanco } = await createTestDb());
});
afterAll(async () => {
  await fecharBanco();
});

let app: FastifyInstance;
let agora: number;
const avancar = (segundos: number) => {
  agora += segundos * 1000;
};

interface Opcoes {
  captcha?: CaptchaVerifier;
  env?: Record<string, string>;
}

async function subir({ captcha, env }: Opcoes = {}) {
  agora = T0;
  await db.delete(sessoes);
  await db.delete(eventosAuditoria);
  await semear();
  app = await buildApp({
    env: loadEnv({ NODE_ENV: 'test', ...env }),
    db,
    auth: {
      hasher,
      now: () => agora,
      ...(captcha ? { captcha } : {}),
    },
  });
  app.get(
    '/api/_teste/usuarios',
    { preHandler: app.guards.requirePermission('usuarios:gerenciar') },
    async () => ({
      ok: true,
    }),
  );
}

afterEach(async () => {
  await app?.close();
});

interface Envio {
  body?: unknown;
  cookie?: string;
  ip?: string;
  headers?: Record<string, string>;
  /** Padrão: manda Origin e cabeçalho CSRF corretos. */
  semProtecao?: boolean;
}

function enviar(method: 'GET' | 'POST', url: string, envio: Envio = {}) {
  const protecao = envio.semProtecao ? {} : { origin: ORIGEM, [CSRF_HEADER]: '1' };
  return app.inject({
    method,
    url,
    remoteAddress: envio.ip ?? IP,
    headers: {
      ...protecao,
      ...(envio.cookie ? { cookie: envio.cookie } : {}),
      ...envio.headers,
    },
    ...(envio.body !== undefined ? { payload: envio.body as object } : {}),
  });
}

async function identificar(email: string, extra: Envio & { turnstileToken?: string } = {}) {
  const { turnstileToken, ...envio } = extra;
  const res = await enviar('POST', '/api/auth/identify', {
    ...envio,
    body: { email, ...(turnstileToken ? { turnstileToken } : {}) },
  });
  return res;
}

async function ticketDe(email: string, extra: Envio & { turnstileToken?: string } = {}) {
  const res = await identificar(email, extra);
  expect(res.statusCode).toBe(200);
  return (res.json() as { ticket: string }).ticket;
}

async function entrar(
  email: string,
  senha: string,
  extra: Envio & { manterConectado?: boolean; turnstileToken?: string; ticket?: string } = {},
) {
  const { manterConectado, turnstileToken, ticket, ...envio } = extra;
  const t =
    ticket ?? (await ticketDe(email, { ...envio, ...(turnstileToken ? { turnstileToken } : {}) }));
  return enviar('POST', '/api/auth/login', {
    ...envio,
    body: {
      ticket: t,
      senha,
      ...(manterConectado !== undefined ? { manterConectado } : {}),
      ...(turnstileToken ? { turnstileToken } : {}),
    },
  });
}

const cookieDe = (res: { cookies: { name: string; value: string }[] }) => {
  const c = res.cookies.find((x) => x.name === 'sid');
  return c ? `sid=${c.value}` : undefined;
};

const auditoria = () => db.select().from(eventosAuditoria);

describe('POST /api/auth/identify', () => {
  beforeEach(() => subir());

  it('devolve um bilhete de 5 minutos e normaliza o e-mail', async () => {
    const res = await identificar('  DONO@Teste.COM ');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ expiresInSeconds: 300 });
    // O e-mail vai normalizado: dá para entrar com a senha usando o bilhete.
    const ticket = (res.json() as { ticket: string }).ticket;
    expect((await entrar(EMAILS.dono, SENHA, { ticket })).statusCode).toBe(200);
  });

  it('responde igual para e-mail que existe e para e-mail que não existe', async () => {
    const [existe, naoExiste] = await Promise.all([
      identificar(EMAILS.dono),
      identificar(EMAILS.inexistente),
    ]);
    expect(naoExiste.statusCode).toBe(existe.statusCode);
    expect(Object.keys(naoExiste.json())).toEqual(Object.keys(existe.json()));
    expect((naoExiste.json() as { expiresInSeconds: number }).expiresInSeconds).toBe(
      (existe.json() as { expiresInSeconds: number }).expiresInSeconds,
    );
  });

  it('recusa e-mail inválido e corpo ausente com o formato padrão de erro', async () => {
    const invalido = await identificar('isto-nao-e-email');
    expect(invalido.statusCode).toBe(400);
    expect(invalido.json()).toMatchObject({ error: { code: 'VALIDATION_FAILED' } });

    const vazio = await enviar('POST', '/api/auth/identify', {
      headers: { 'content-type': 'application/json' },
    });
    expect(vazio.statusCode).toBeGreaterThanOrEqual(400);
    expect(vazio.statusCode).toBeLessThan(500);
    expect(vazio.json()).toHaveProperty('error.code');
  });

  it('limita por IP: o 31º pedido no minuto recebe 429 com o tempo de espera', async () => {
    for (let i = 0; i < 30; i++)
      expect((await identificar(`u${i}@teste.com`)).statusCode).toBe(200);
    const res = await identificar('u31@teste.com');
    expect(res.statusCode).toBe(429);
    expect(res.json()).toMatchObject({
      error: { code: 'RATE_LIMITED', retryAfterSeconds: expect.any(Number) },
    });
    expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
    // Outro IP não é afetado.
    expect((await identificar('u32@teste.com', { ip: '198.51.100.20' })).statusCode).toBe(200);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => subir());

  it('entra com a senha certa, devolve a sessão e define o cookie seguro', async () => {
    const res = await entrar(EMAILS.dono, SENHA);
    expect(res.statusCode).toBe(200);
    const sessao = res.json() as Session;
    expect(sessao).toMatchObject({
      usuario: { nome: 'Dora Dona', email: EMAILS.dono },
      academia: { id: academiaId, nome: 'Academia Teste' },
      papel: 'dono',
    });
    expect(sessao.permissoes).toContain('usuarios:gerenciar');

    const cookie = res.cookies.find((c) => c.name === 'sid');
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Lax', path: '/' });
    // Sem "Manter conectado": cookie de sessão, que some quando o navegador fecha.
    expect(cookie?.maxAge).toBeUndefined();
    expect(cookie?.secure).toBeFalsy();
  });

  it('"Manter conectado" dá ao cookie validade de 30 dias', async () => {
    const res = await entrar(EMAILS.dono, SENHA, { manterConectado: true });
    expect(res.cookies.find((c) => c.name === 'sid')?.maxAge).toBe(30 * DIA);
  });

  it('o gerente vê os painéis mas não gerencia usuários', async () => {
    const res = await entrar(EMAILS.gerente, SENHA);
    const sessao = res.json() as Session;
    expect(sessao.papel).toBe('gerente');
    expect(sessao.permissoes).toContain('financeiro:ver');
    expect(sessao.permissoes).not.toContain('usuarios:gerenciar');
  });

  it('guarda só o hash do token: nem o token, nem a senha, nem o bilhete vão para o banco', async () => {
    const ticket = await ticketDe(EMAILS.dono);
    const res = await entrar(EMAILS.dono, SENHA, { ticket });
    const token = cookieDe(res)?.slice('sid='.length) ?? '';
    expect(token).not.toBe('');

    const linhas = await db.select().from(sessoes);
    expect(linhas).toHaveLength(1);
    expect(linhas[0]?.tokenHash).toBe(createHash('sha256').update(token).digest('hex'));
    const tudo = JSON.stringify([linhas, await auditoria()]);
    for (const segredo of [token, SENHA, ticket]) expect(tudo).not.toContain(segredo);
  });

  describe('as falhas de credencial são indistinguíveis', () => {
    const casos = [
      ['senha errada', EMAILS.dono, 'senha-errada'],
      ['e-mail que não existe', EMAILS.inexistente, SENHA],
      ['usuário inativo, com a senha certa', EMAILS.inativo, SENHA],
      ['usuário sem vínculo com academia, com a senha certa', EMAILS.semVinculo, SENHA],
    ] as const;

    it.each(casos)('%s', async (_nome, email, senha) => {
      const res = await entrar(email, senha);
      expect(res.statusCode).toBe(401);
      const { error } = res.json() as { error: Record<string, unknown> };
      expect(error).toMatchObject({
        code: 'INVALID_CREDENTIALS',
        message: 'Senha incorreta. Confira e tente de novo.',
      });
      expect(Object.keys(error).sort()).toEqual(['code', 'message', 'requestId']);
      expect(res.cookies).toHaveLength(0);
    });

    it('e o motivo real fica só na auditoria, sem o e-mail de quem não existe', async () => {
      await entrar(EMAILS.inexistente, SENHA);
      await entrar(EMAILS.inativo, SENHA);
      const eventos = await auditoria();
      expect(eventos.map((e) => e.detalhes)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ motivo: 'usuario_inexistente', emailHash: expect.any(String) }),
          { motivo: 'usuario_inativo' },
        ]),
      );
      expect(JSON.stringify(eventos)).not.toContain(EMAILS.inexistente);
    });
  });

  it('conta e-mails que não existem do mesmo jeito: a 5ª tentativa pausa nos dois casos', async () => {
    const statusDe = async (email: string, ip: string) => {
      const ticket = await ticketDe(email, { ip });
      const status: number[] = [];
      for (let i = 0; i < 5; i++)
        status.push((await entrar(email, 'errada', { ticket, ip })).statusCode);
      return status;
    };
    expect(await statusDe(EMAILS.dono, '198.51.100.1')).toEqual([401, 401, 401, 401, 429]);
    expect(await statusDe(EMAILS.inexistente, '198.51.100.2')).toEqual([401, 401, 401, 401, 429]);
  });

  it('na pausa nem a senha certa entra, e depois de 1 minuto volta ao normal', async () => {
    const ticket = await ticketDe(EMAILS.dono);
    for (let i = 0; i < 4; i++) await entrar(EMAILS.dono, 'errada', { ticket });
    const quinta = await entrar(EMAILS.dono, 'errada', { ticket });
    expect(quinta.statusCode).toBe(429);
    expect(quinta.json()).toMatchObject({ error: { code: 'RATE_LIMITED', retryAfterSeconds: 60 } });
    expect(quinta.headers['retry-after']).toBe('60');

    const certaNaPausa = await entrar(EMAILS.dono, SENHA, { ticket });
    expect(certaNaPausa.statusCode).toBe(429);
    expect(certaNaPausa.cookies).toHaveLength(0);
    expect(await auditoria()).toEqual(
      expect.arrayContaining([expect.objectContaining({ tipo: 'login_bloqueado' })]),
    );

    avancar(61);
    const novoTicket = await ticketDe(EMAILS.dono);
    expect((await entrar(EMAILS.dono, SENHA, { ticket: novoTicket })).statusCode).toBe(200);
  });

  it('entrar com sucesso zera a contagem de erros', async () => {
    const ticket = await ticketDe(EMAILS.dono);
    for (let i = 0; i < 2; i++) await entrar(EMAILS.dono, 'errada', { ticket });
    expect((await entrar(EMAILS.dono, SENHA, { ticket })).statusCode).toBe(200);
    for (let i = 0; i < 4; i++) {
      expect((await entrar(EMAILS.dono, 'errada', { ticket })).statusCode).toBe(401);
    }
  });

  it('o erro de uma pessoa em outro IP não pausa quem está certo', async () => {
    const ticket = await ticketDe(EMAILS.dono, { ip: '198.51.100.1' });
    for (let i = 0; i < 5; i++) await entrar(EMAILS.dono, 'errada', { ticket, ip: '198.51.100.1' });
    expect((await entrar(EMAILS.dono, SENHA, { ip: '198.51.100.99' })).statusCode).toBe(200);
  });

  describe('bilhete', () => {
    it('recusa bilhete adulterado, de outro e-mail ou lixo', async () => {
      const dono = await ticketDe(EMAILS.dono);
      const gerente = await ticketDe(EMAILS.gerente);
      const [corpoGerente] = gerente.split('.');
      const [, assinaturaDono] = dono.split('.');

      for (const ticket of [`${corpoGerente}.${assinaturaDono}`, `${dono}x`, 'lixo', 'a.b.c']) {
        const res = await entrar(EMAILS.dono, SENHA, { ticket });
        expect(res.statusCode).toBe(400);
        expect(res.json()).toMatchObject({ error: { code: 'TICKET_INVALID' } });
      }
    });

    it('o bilhete decide quem entra: o e-mail não vem de outro lugar', async () => {
      // Bilhete do gerente com a senha do dono não entra como ninguém.
      const gerente = await ticketDe(EMAILS.gerente);
      const res = await enviar('POST', '/api/auth/login', {
        body: { ticket: gerente, senha: SENHA, email: EMAILS.dono },
      });
      expect(res.statusCode).toBe(200);
      expect((res.json() as Session).usuario.email).toBe(EMAILS.gerente);
    });

    it('vence depois de 5 minutos', async () => {
      const ticket = await ticketDe(EMAILS.dono);
      avancar(300);
      const res = await entrar(EMAILS.dono, SENHA, { ticket });
      expect(res.statusCode).toBe(400);
      expect(res.json()).toMatchObject({ error: { code: 'TICKET_INVALID' } });
    });
  });

  it('recusa senha acima do teto de tamanho sem gastar o hash', async () => {
    const res = await entrar(EMAILS.dono, 'a'.repeat(257));
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ error: { code: 'VALIDATION_FAILED' } });
  });

  it('limita o login por IP: a 21ª tentativa em 10 minutos recebe 429', async () => {
    const codigos: number[] = [];
    for (let i = 0; i < 21; i++) {
      codigos.push(
        (await entrar(`pessoa${i}@teste.com`, 'errada', { ip: '198.51.100.50' })).statusCode,
      );
    }
    expect(codigos.slice(0, 20).every((c) => c === 401)).toBe(true);
    expect(codigos[20]).toBe(429);
  });

  it('um erro ao gravar a auditoria não derruba o login', async () => {
    const quebrado = new Proxy(db, {
      get(alvo, prop, receptor) {
        if (prop === 'insert') {
          return (tabela: unknown) => {
            if (tabela === eventosAuditoria) throw new Error('falha simulada');
            return alvo.insert(tabela as typeof eventosAuditoria);
          };
        }
        const valor = Reflect.get(alvo, prop, receptor);
        return typeof valor === 'function' ? valor.bind(alvo) : valor;
      },
    }) as Database;
    await app.close();
    app = await buildApp({
      env: loadEnv({ NODE_ENV: 'test' }),
      db: quebrado,
      auth: { hasher, now: () => agora },
    });
    expect((await entrar(EMAILS.dono, SENHA)).statusCode).toBe(200);
    expect((await entrar(EMAILS.dono, 'errada')).statusCode).toBe(401);
  });
});

describe('Turnstile', () => {
  beforeEach(() => subir({ captcha: captchaFalso }));

  it('o passo 1 exige o Turnstile resolvido', async () => {
    const sem = await identificar(EMAILS.dono);
    expect(sem.statusCode).toBe(428);
    expect(sem.json()).toMatchObject({ error: { code: 'CAPTCHA_REQUIRED' } });

    const ruim = await identificar(EMAILS.dono, { turnstileToken: 'falso' });
    expect(ruim.statusCode).toBe(428);
    expect(await auditoria()).toEqual(
      expect.arrayContaining([expect.objectContaining({ tipo: 'captcha_falhou' })]),
    );

    expect((await identificar(EMAILS.dono, { turnstileToken: 'ok' })).statusCode).toBe(200);
  });

  it('depois de 3 erros seguidos o login volta a exigir o Turnstile e avisa antes', async () => {
    const ticket = await ticketDe(EMAILS.dono, { turnstileToken: 'ok' });
    const primeira = await entrar(EMAILS.dono, 'errada', { ticket });
    expect(primeira.json()).not.toHaveProperty('error.captchaRequired');
    await entrar(EMAILS.dono, 'errada', { ticket });
    const terceira = await entrar(EMAILS.dono, 'errada', { ticket });
    expect(terceira.statusCode).toBe(401);
    expect(terceira.json()).toMatchObject({
      error: { code: 'INVALID_CREDENTIALS', captchaRequired: true },
    });

    const sem = await entrar(EMAILS.dono, SENHA, { ticket });
    expect(sem.statusCode).toBe(428);
    const ruim = await entrar(EMAILS.dono, SENHA, { ticket, turnstileToken: 'falso' });
    expect(ruim.statusCode).toBe(428);
    expect(ruim.cookies).toHaveLength(0);

    const bom = await entrar(EMAILS.dono, SENHA, { ticket, turnstileToken: 'ok' });
    expect(bom.statusCode).toBe(200);
  });

  it('a falha do Turnstile não conta como erro de senha', async () => {
    const ticket = await ticketDe(EMAILS.dono, { turnstileToken: 'ok' });
    for (let i = 0; i < 3; i++) await entrar(EMAILS.dono, 'errada', { ticket });
    for (let i = 0; i < 10; i++) await entrar(EMAILS.dono, SENHA, { ticket });
    // Continua em 3 erros (nada de pausa), então o Turnstile resolvido ainda deixa entrar.
    expect((await entrar(EMAILS.dono, SENHA, { ticket, turnstileToken: 'ok' })).statusCode).toBe(
      200,
    );
  });
});

describe('GET /api/auth/session', () => {
  beforeEach(() => subir());

  async function logar(manter = false) {
    const res = await entrar(EMAILS.dono, SENHA, { manterConectado: manter });
    return cookieDe(res) as string;
  }

  it('devolve a sessão de quem está logado e recusa quem não está', async () => {
    const cookie = await logar();
    const ok = await enviar('GET', '/api/auth/session', { cookie, semProtecao: true });
    expect(ok.statusCode).toBe(200);
    expect(ok.json()).toMatchObject({ papel: 'dono', usuario: { email: EMAILS.dono } });

    const sem = await enviar('GET', '/api/auth/session', { semProtecao: true });
    expect(sem.statusCode).toBe(401);
    expect(sem.json()).toMatchObject({ error: { code: 'UNAUTHENTICATED' } });
  });

  it('cookie inventado dá 401 e manda o navegador esquecê-lo', async () => {
    const res = await enviar('GET', '/api/auth/session', {
      cookie: 'sid=inventado',
      semProtecao: true,
    });
    expect(res.statusCode).toBe(401);
    expect(res.headers['set-cookie']).toMatch(/sid=;/);
  });

  it('vence depois de 8 horas sem uso, mas o uso renova o prazo', async () => {
    const parada = await logar();
    avancar(8 * HORA + 1);
    expect(
      (await enviar('GET', '/api/auth/session', { cookie: parada, semProtecao: true })).statusCode,
    ).toBe(401);

    const ativa = await logar();
    avancar(7 * HORA);
    expect(
      (await enviar('GET', '/api/auth/session', { cookie: ativa, semProtecao: true })).statusCode,
    ).toBe(200);
    avancar(7 * HORA);
    expect(
      (await enviar('GET', '/api/auth/session', { cookie: ativa, semProtecao: true })).statusCode,
    ).toBe(200);
  });

  it('"Manter conectado" dura 30 dias e nenhuma sessão passa desse teto', async () => {
    const cookie = await logar(true);
    avancar(20 * DIA);
    expect(
      (await enviar('GET', '/api/auth/session', { cookie, semProtecao: true })).statusCode,
    ).toBe(200);
    // O uso no dia 20 renovaria até o dia 50, mas o teto é 30 dias desde a criação.
    avancar(10 * DIA + 1);
    expect(
      (await enviar('GET', '/api/auth/session', { cookie, semProtecao: true })).statusCode,
    ).toBe(401);
  });

  it('desativar o usuário ou tirá-lo da academia derruba a sessão na hora', async () => {
    const cookie = await logar();
    await db.update(usuarios).set({ ativo: false }).where(eq(usuarios.email, EMAILS.dono));
    expect(
      (await enviar('GET', '/api/auth/session', { cookie, semProtecao: true })).statusCode,
    ).toBe(401);

    await db.update(usuarios).set({ ativo: true }).where(eq(usuarios.email, EMAILS.dono));
    expect(
      (await enviar('GET', '/api/auth/session', { cookie, semProtecao: true })).statusCode,
    ).toBe(200);
    await db.delete(vinculos).where(eq(vinculos.academiaId, academiaId));
    expect(
      (await enviar('GET', '/api/auth/session', { cookie, semProtecao: true })).statusCode,
    ).toBe(401);
  });

  it('sessão apagada no banco deixa de valer', async () => {
    const cookie = await logar();
    await db.delete(sessoes);
    expect(
      (await enviar('GET', '/api/auth/session', { cookie, semProtecao: true })).statusCode,
    ).toBe(401);
  });

  it('o papel manda: gerente leva 403 onde só o dono entra, dono entra, anônimo leva 401', async () => {
    const dono = await logar();
    const gerente = cookieDe(await entrar(EMAILS.gerente, SENHA)) as string;
    const rota = '/api/_teste/usuarios';
    expect((await enviar('GET', rota, { cookie: dono, semProtecao: true })).statusCode).toBe(200);
    const proibido = await enviar('GET', rota, { cookie: gerente, semProtecao: true });
    expect(proibido.statusCode).toBe(403);
    expect(proibido.json()).toMatchObject({ error: { code: 'FORBIDDEN' } });
    expect((await enviar('GET', rota, { semProtecao: true })).statusCode).toBe(401);
  });
});

describe('POST /api/auth/logout', () => {
  beforeEach(() => subir());

  it('apaga a sessão, limpa o cookie e registra o evento', async () => {
    const cookie = cookieDe(await entrar(EMAILS.dono, SENHA)) as string;
    const res = await enviar('POST', '/api/auth/logout', { cookie });
    expect(res.statusCode).toBe(204);
    expect(res.headers['set-cookie']).toMatch(/sid=;/);
    expect(await db.select().from(sessoes)).toHaveLength(0);
    expect(
      (await enviar('GET', '/api/auth/session', { cookie, semProtecao: true })).statusCode,
    ).toBe(401);
    expect(await auditoria()).toEqual(
      expect.arrayContaining([expect.objectContaining({ tipo: 'logout' })]),
    );
  });

  it('aceita o logout de um fetch que manda content-type JSON com corpo vazio', async () => {
    const cookie = cookieDe(await entrar(EMAILS.dono, SENHA)) as string;
    const res = await enviar('POST', '/api/auth/logout', {
      cookie,
      headers: { 'content-type': 'application/json' },
    });
    expect(res.statusCode).toBe(204);
    expect(await db.select().from(sessoes)).toHaveLength(0);
  });

  it('quem já estava deslogado também recebe 204', async () => {
    expect((await enviar('POST', '/api/auth/logout')).statusCode).toBe(204);
  });
});

describe('proteção contra CSRF', () => {
  beforeEach(() => subir());

  const alvos = ['/api/auth/identify', '/api/auth/login', '/api/auth/logout'] as const;

  it.each(alvos)(
    '%s recusa requisição sem Origin, de outra origem ou sem o cabeçalho',
    async (url) => {
      const corpo = { email: EMAILS.dono, ticket: 'x', senha: 'y' };
      const variantes: Record<string, Record<string, string>> = {
        'sem Origin': { [CSRF_HEADER]: '1' },
        'Origin de outro site': { origin: 'https://site-malicioso.example', [CSRF_HEADER]: '1' },
        'Origin parecido': { origin: `${ORIGEM}.malicioso.example`, [CSRF_HEADER]: '1' },
        'sem o cabeçalho': { origin: ORIGEM },
        'cabeçalho vazio': { origin: ORIGEM, [CSRF_HEADER]: '' },
      };
      for (const [nome, headers] of Object.entries(variantes)) {
        const res = await enviar('POST', url, { body: corpo, headers, semProtecao: true });
        expect(res.statusCode, nome).toBe(403);
        expect(res.json(), nome).toMatchObject({ error: { code: 'FORBIDDEN' } });
      }
    },
  );

  it('o logout sem proteção não encerra a sessão', async () => {
    const cookie = cookieDe(await entrar(EMAILS.dono, SENHA)) as string;
    const res = await enviar('POST', '/api/auth/logout', { cookie, semProtecao: true });
    expect(res.statusCode).toBe(403);
    expect(
      (await enviar('GET', '/api/auth/session', { cookie, semProtecao: true })).statusCode,
    ).toBe(200);
  });

  it('a recusa não gasta tentativas do contador', async () => {
    const ticket = await ticketDe(EMAILS.dono);
    for (let i = 0; i < 10; i++) {
      await enviar('POST', '/api/auth/login', {
        body: { ticket, senha: 'errada' },
        semProtecao: true,
      });
    }
    expect((await entrar(EMAILS.dono, SENHA, { ticket })).statusCode).toBe(200);
  });

  it('leituras (GET) não precisam do cabeçalho', async () => {
    expect((await enviar('GET', '/api/health', { semProtecao: true })).statusCode).toBe(200);
  });
});

describe('IP do cliente', () => {
  it('ignora X-Forwarded-For quando não há proxy configurado', async () => {
    await subir();
    let ultimo = 200;
    for (let i = 0; i < 31; i++) {
      const res = await identificar(`u${i}@teste.com`, {
        headers: { 'x-forwarded-for': `198.51.100.${i}` },
      });
      ultimo = res.statusCode;
    }
    expect(ultimo).toBe(429);
  });

  it('usa X-Forwarded-For quando há 1 proxy confiável', async () => {
    await subir({ env: { TRUST_PROXY_HOPS: '1' } });
    for (let i = 0; i < 31; i++) {
      const res = await identificar(`u${i}@teste.com`, {
        ip: '10.0.0.1',
        headers: { 'x-forwarded-for': `198.51.100.${i}` },
      });
      expect(res.statusCode).toBe(200);
    }
  });
});

describe('produção', () => {
  it('o cookie usa o prefixo __Host- e o atributo Secure', async () => {
    agora = T0;
    await subir();
    await app.close();
    app = await buildApp({
      env: loadEnv({
        NODE_ENV: 'production',
        LOG_LEVEL: 'silent',
        DATABASE_URL: 'postgres://x',
        SESSION_SECRET: 'a'.repeat(32),
        REDIS_URL: 'redis://x',
        TURNSTILE_SECRET: 'x',
        APP_ORIGIN: ORIGEM,
      }),
      db,
      auth: {
        hasher,
        now: () => agora,
        store: createMemoryCounterStore(() => agora),
        captcha: { enabled: false, verify: async () => true },
      },
    });
    const res = await entrar(EMAILS.dono, SENHA);
    expect(res.statusCode).toBe(200);
    expect(res.cookies[0]).toMatchObject({
      name: '__Host-sid',
      secure: true,
      httpOnly: true,
      path: '/',
    });
    expect(res.cookies[0]?.domain).toBeUndefined();
  });
});

it('recusa JSON malformado e protótipo envenenado com 400', async () => {
  await subir();
  const malformado = await enviar('POST', '/api/auth/identify', {
    headers: { 'content-type': 'application/json' },
    body: '{"email":' as never,
  });
  expect(malformado.statusCode).toBe(400);
  const envenenado = await enviar('POST', '/api/auth/identify', {
    headers: { 'content-type': 'application/json' },
    body: '{"email":"a@b.co","__proto__":{"admin":true}}' as never,
  });
  expect(envenenado.statusCode).toBe(400);
});

it('recusa corpo grande demais', async () => {
  await subir();
  const res = await enviar('POST', '/api/auth/identify', {
    body: { email: 'a@b.co', lixo: 'x'.repeat(40_000) },
  });
  expect(res.statusCode).toBe(413);
});
