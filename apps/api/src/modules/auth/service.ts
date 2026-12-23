import {
  type IdentifyRequest,
  type IdentifyResponse,
  type LoginBody,
  MENSAGEM_SENHA_INCORRETA,
  normalizeEmail,
  type Session,
} from '@nexus/shared';
import { asc, eq } from 'drizzle-orm';
import type { FastifyBaseLogger } from 'fastify';
import { academias, credenciais, usuarios, vinculos } from '../../db/schema/index.ts';
import type { Database } from '../../db/types.ts';
import { AppError } from '../../plugins/errors.ts';
import { type AttemptPolicy, REGRAS } from './attempts.ts';
import { registrarAuditoria } from './audit.ts';
import type { CaptchaVerifier } from './captcha.ts';
import type { PasswordHasher } from './password.ts';
import {
  apagarSessoesVencidas,
  buscarSessao,
  criarSessao,
  encerrarSessao,
  montarSessao,
} from './session-service.ts';
import { TICKET_TTL_SECONDS, type TicketSigner } from './ticket.ts';

export interface AuthDeps {
  db: Database;
  hasher: PasswordHasher;
  captcha: CaptchaVerifier;
  attempts: AttemptPolicy;
  tickets: TicketSigner;
  /** Identificador estável e não reversível do e-mail, para contadores e auditoria. */
  emailKey: (email: string) => string;
  now: () => number;
}

export interface ClientContext {
  ip: string;
  userAgent?: string;
  log: FastifyBaseLogger;
}

export interface LoginResult {
  session: Session;
  token: string;
  maxAgeSeconds?: number;
}

export type AuthService = ReturnType<typeof createAuthService>;

export function createAuthService(deps: AuthDeps) {
  const { db, hasher, captcha, attempts, tickets, emailKey, now } = deps;

  const audit = (client: ClientContext, evento: Parameters<typeof registrarAuditoria>[1]) =>
    registrarAuditoria(
      db,
      { ip: client.ip, ...(client.userAgent ? { userAgent: client.userAgent } : {}), ...evento },
      client.log,
    );

  async function limitarPorIp(escopo: 'identify' | 'login', client: ClientContext) {
    const resultado = await attempts.hitIpLimit(escopo, client.ip);
    if (!resultado.allowed) {
      client.log.warn({ escopo, ip: client.ip }, 'limite por IP estourado');
      throw new AppError(429, 'RATE_LIMITED', { retryAfterSeconds: resultado.retryAfterSeconds });
    }
  }

  async function exigirTurnstile(token: string | undefined, client: ClientContext) {
    if (!captcha.enabled) return;
    if (await captcha.verify(token, client.ip)) return;
    if (token) await audit(client, { tipo: 'captcha_falhou' });
    throw new AppError(428, 'CAPTCHA_REQUIRED');
  }

  async function buscarConta(email: string) {
    const [conta] = await db
      .select({
        id: usuarios.id,
        nome: usuarios.nome,
        email: usuarios.email,
        ativo: usuarios.ativo,
        senhaHash: credenciais.senhaHash,
        papel: vinculos.papel,
        academiaId: academias.id,
        academiaNome: academias.nome,
      })
      .from(usuarios)
      .leftJoin(credenciais, eq(credenciais.usuarioId, usuarios.id))
      .leftJoin(vinculos, eq(vinculos.usuarioId, usuarios.id))
      .leftJoin(academias, eq(academias.id, vinculos.academiaId))
      .where(eq(usuarios.email, email))
      // Com mais de uma academia, entra na vinculada primeiro (escolha de academia vem depois).
      .orderBy(asc(vinculos.criadoEm), asc(vinculos.id))
      .limit(1);
    return conta;
  }

  return {
    /** Passo 1. Resposta idêntica exista a conta ou não: não consulta o banco. */
    async identify(body: IdentifyRequest, client: ClientContext): Promise<IdentifyResponse> {
      await limitarPorIp('identify', client);
      await exigirTurnstile(body.turnstileToken, client);
      return {
        ticket: tickets.sign(normalizeEmail(body.email)),
        expiresInSeconds: TICKET_TTL_SECONDS,
      };
    },

    /** Passo 2. */
    async login(body: LoginBody, client: ClientContext): Promise<LoginResult> {
      await limitarPorIp('login', client);

      const email = tickets.verify(body.ticket);
      if (!email) throw new AppError(400, 'TICKET_INVALID');
      const chave = emailKey(email);

      const estado = await attempts.check(chave, client.ip);
      if (estado.blocked) {
        await audit(client, {
          tipo: 'login_bloqueado',
          detalhes: { emailHash: chave, retryAfterSeconds: estado.retryAfterSeconds },
        });
        throw new AppError(429, 'RATE_LIMITED', { retryAfterSeconds: estado.retryAfterSeconds });
      }
      if (estado.captchaRequired) await exigirTurnstile(body.turnstileToken, client);

      const conta = await buscarConta(email);

      // Sempre gasta uma verificação de senha, exista a conta ou não.
      let senhaConfere = false;
      if (conta?.senhaHash) senhaConfere = await hasher.verify(conta.senhaHash, body.senha);
      else await hasher.verifyDummy(body.senha);

      const motivo = !conta
        ? 'usuario_inexistente'
        : !conta.senhaHash
          ? 'sem_credencial'
          : !senhaConfere
            ? 'senha_incorreta'
            : !conta.ativo
              ? 'usuario_inativo'
              : !conta.papel || !conta.academiaId || !conta.academiaNome
                ? 'sem_vinculo'
                : null;

      if (motivo || !conta || !conta.papel || !conta.academiaId || !conta.academiaNome) {
        const { failures, pauseSeconds } = await attempts.recordFailure(chave, client.ip);
        await audit(client, {
          tipo: 'login_falha',
          usuarioId: conta?.id ?? null,
          academiaId: conta?.academiaId ?? null,
          detalhes: { motivo, ...(conta ? {} : { emailHash: chave }) },
        });
        if (pauseSeconds > 0) {
          throw new AppError(429, 'RATE_LIMITED', { retryAfterSeconds: pauseSeconds });
        }
        throw new AppError(401, 'INVALID_CREDENTIALS', {
          message: MENSAGEM_SENHA_INCORRETA,
          ...(captcha.enabled && failures >= REGRAS.falhasParaCaptcha
            ? { captchaRequired: true as const }
            : {}),
        });
      }

      await attempts.recordSuccess(chave, client.ip);
      const agora = new Date(now());
      const sessao = await criarSessao(
        db,
        {
          usuarioId: conta.id,
          academiaId: conta.academiaId,
          manterConectado: body.manterConectado,
          ip: client.ip,
          ...(client.userAgent ? { userAgent: client.userAgent } : {}),
        },
        agora,
      );
      await audit(client, {
        tipo: 'login_sucesso',
        usuarioId: conta.id,
        academiaId: conta.academiaId,
        detalhes: { manterConectado: body.manterConectado },
      });
      // Faxina barata; se falhar, não atrapalha quem acabou de entrar.
      apagarSessoesVencidas(db, agora).catch((error: unknown) =>
        client.log.warn({ err: error }, 'falha ao limpar sessões vencidas'),
      );

      return {
        session: montarSessao({
          usuario: { id: conta.id, nome: conta.nome, email: conta.email },
          academia: { id: conta.academiaId, nome: conta.academiaNome },
          papel: conta.papel,
        }),
        ...sessao,
      };
    },

    async logout(token: string | undefined, client: ClientContext): Promise<void> {
      if (!token) return;
      const encerrada = await encerrarSessao(db, token);
      if (encerrada) {
        await audit(client, { tipo: 'logout', ...encerrada });
      }
    },

    sessionFor(token: string): Promise<Session | null> {
      return buscarSessao(db, token, new Date(now()));
    },
  };
}
