import { Redis } from 'ioredis';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  type CounterStore,
  createMemoryCounterStore,
  createRedisCounterStore,
} from './counter-store.ts';

/** Os mesmos testes valem para as duas implementações. */
function contrato(
  nome: string,
  criar: () => Promise<{ store: CounterStore; avancar: (s: number) => Promise<void> }>,
) {
  describe(nome, () => {
    let store: CounterStore;
    let avancar: (segundos: number) => Promise<void>;

    beforeEach(async () => {
      ({ store, avancar } = await criar());
    });

    it('soma a partir de 1 e lembra o valor', async () => {
      expect(await store.get('a')).toBe(0);
      expect(await store.increment('a', 60)).toBe(1);
      expect(await store.increment('a', 60)).toBe(2);
      expect(await store.get('a')).toBe(2);
    });

    it('o prazo começa na primeira soma e não é renovado por padrão', async () => {
      await store.increment('a', 10);
      await avancar(6);
      await store.increment('a', 10);
      expect(await store.ttl('a')).toBeLessThanOrEqual(4);
      await avancar(5);
      expect(await store.get('a')).toBe(0);
    });

    it('com renew, cada soma reinicia o prazo', async () => {
      await store.increment('a', 10, { renew: true });
      await avancar(8);
      await store.increment('a', 10, { renew: true });
      expect(await store.ttl('a')).toBeGreaterThan(8);
      await avancar(8);
      expect(await store.get('a')).toBe(2);
    });

    it('depois de vencer, recomeça do 1', async () => {
      await store.increment('a', 5);
      await store.increment('a', 5);
      await avancar(6);
      expect(await store.increment('a', 5)).toBe(1);
    });

    it('set grava o valor com prazo e ttl diz quanto falta', async () => {
      await store.set('pausa', 1, 60);
      expect(await store.get('pausa')).toBe(1);
      const restante = await store.ttl('pausa');
      expect(restante).toBeGreaterThan(55);
      expect(restante).toBeLessThanOrEqual(60);
      expect(await store.ttl('nao-existe')).toBe(0);
    });

    it('delete apaga várias chaves, e nenhuma é aceitável', async () => {
      await store.increment('a', 60);
      await store.increment('b', 60);
      await store.delete('a', 'b', 'c');
      await store.delete();
      expect(await store.get('a')).toBe(0);
      expect(await store.get('b')).toBe(0);
    });

    it('chaves diferentes não se misturam', async () => {
      await store.increment('x', 60);
      expect(await store.get('y')).toBe(0);
    });
  });
}

contrato('CounterStore em memória', async () => {
  let agora = Date.UTC(2026, 11, 22);
  return {
    store: createMemoryCounterStore(() => agora),
    avancar: async (s) => {
      agora += s * 1000;
    },
  };
});

// Só roda com um Redis de verdade (REDIS_URL definido, como no CI).
const redisUrl = process.env.REDIS_URL;
describe.skipIf(!redisUrl)('CounterStore no Redis', () => {
  let redis: Redis;
  const prefixo = `nexus-teste-${process.pid}:`;

  beforeAll(() => {
    redis = new Redis(redisUrl as string);
  });
  afterAll(async () => {
    const chaves = await redis.keys(`${prefixo}*`);
    if (chaves.length > 0) await redis.del(...chaves);
    redis.disconnect();
  });

  contrato('contrato', async () => {
    const chaves = await redis.keys(`${prefixo}*`);
    if (chaves.length > 0) await redis.del(...chaves);
    return {
      store: createRedisCounterStore(redis, prefixo),
      // O Redis conta o tempo sozinho: espera de verdade, em frações curtas.
      avancar: async (s) => {
        await new Promise((r) => setTimeout(r, s * 1000));
      },
    };
  });
});
