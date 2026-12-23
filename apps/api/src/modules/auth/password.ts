import { hash, verify } from '@node-rs/argon2';

export interface PasswordHasher {
  hash(senha: string): Promise<string>;
  verify(hash: string, senha: string): Promise<boolean>;
  /**
   * Gasta o mesmo tempo de uma verificação de verdade. Usado quando o e-mail não
   * existe, para que o tempo de resposta não revele se a conta existe.
   */
  verifyDummy(senha: string): Promise<void>;
}

export interface Argon2Params {
  /** Memória em KiB. */
  memoryCost: number;
  timeCost: number;
  parallelism: number;
}

/** Mínimo recomendado pela OWASP para Argon2id: 19 MiB, 2 passadas, 1 thread. */
export const ARGON2_PADRAO: Argon2Params = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };

export function createPasswordHasher(params: Argon2Params = ARGON2_PADRAO): PasswordHasher {
  // O algoritmo padrão da biblioteca é Argon2id.
  let dummy: Promise<string> | undefined;
  const dummyHash = () => {
    dummy ??= hash('senha-falsa-para-igualar-o-tempo', params);
    return dummy;
  };

  return {
    hash: (senha) => hash(senha, params),
    async verify(hashGuardado, senha) {
      try {
        return await verify(hashGuardado, senha);
      } catch {
        // Hash corrompido ou de formato desconhecido: nunca autentica.
        return false;
      }
    },
    async verifyDummy(senha) {
      await verify(await dummyHash(), senha).catch(() => false);
    },
  };
}
