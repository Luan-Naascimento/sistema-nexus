import type { Redis } from 'ioredis';

/**
 * Contadores com prazo, usados para limitar tentativas. Em produção é o Redis
 * (compartilhado entre instâncias); em testes e desenvolvimento, a memória.
 */
export interface CounterStore {
  /**
   * Soma 1 e devolve o novo valor. O prazo começa na primeira soma; com
   * `renew: true`, cada soma reinicia o prazo.
   */
  increment(key: string, ttlSeconds: number, options?: { renew?: boolean }): Promise<number>;
  /** Valor atual, ou 0 se não existir ou tiver vencido. */
  get(key: string): Promise<number>;
  /** Segundos que faltam para vencer (arredondado para cima), ou 0 se não existir. */
  ttl(key: string): Promise<number>;
  set(key: string, value: number, ttlSeconds: number): Promise<void>;
  delete(...keys: string[]): Promise<void>;
}

export function createMemoryCounterStore(now: () => number = Date.now): CounterStore {
  const entries = new Map<string, { value: number; expiresAt: number }>();

  const live = (key: string) => {
    const entry = entries.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= now()) {
      entries.delete(key);
      return undefined;
    }
    return entry;
  };

  return {
    async increment(key, ttlSeconds, options) {
      const entry = live(key);
      const expiresAt = now() + ttlSeconds * 1000;
      if (!entry) {
        entries.set(key, { value: 1, expiresAt });
        return 1;
      }
      entry.value += 1;
      if (options?.renew) entry.expiresAt = expiresAt;
      return entry.value;
    },
    async get(key) {
      return live(key)?.value ?? 0;
    },
    async ttl(key) {
      const entry = live(key);
      return entry ? Math.ceil((entry.expiresAt - now()) / 1000) : 0;
    },
    async set(key, value, ttlSeconds) {
      entries.set(key, { value, expiresAt: now() + ttlSeconds * 1000 });
    },
    async delete(...keys) {
      for (const key of keys) entries.delete(key);
    },
  };
}

// Soma e define o prazo numa operação só, para nunca sobrar contador sem prazo.
const INCREMENT_SCRIPT = `
local value = redis.call('INCR', KEYS[1])
if value == 1 or ARGV[2] == '1' then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
end
return value
`;

export function createRedisCounterStore(redis: Redis, prefix = 'nexus:'): CounterStore {
  const k = (key: string) => `${prefix}${key}`;

  return {
    async increment(key, ttlSeconds, options) {
      const value = await redis.eval(
        INCREMENT_SCRIPT,
        1,
        k(key),
        ttlSeconds,
        options?.renew ? 1 : 0,
      );
      return Number(value);
    },
    async get(key) {
      return Number((await redis.get(k(key))) ?? 0);
    },
    async ttl(key) {
      const ms = await redis.pttl(k(key));
      return ms > 0 ? Math.ceil(ms / 1000) : 0;
    },
    async set(key, value, ttlSeconds) {
      await redis.set(k(key), value, 'EX', ttlSeconds);
    },
    async delete(...keys) {
      if (keys.length > 0) await redis.del(...keys.map(k));
    },
  };
}
