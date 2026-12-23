import { loadEnv } from '../config/env.ts';
import { createPasswordHasher } from '../modules/auth/password.ts';
import { createDb } from './client.ts';
import { CONTAS_DEV, SENHA_DEV, semearDesenvolvimento } from './seed.ts';

async function main(): Promise<void> {
  const env = loadEnv(process.env);
  if (env.NODE_ENV === 'production') {
    throw new Error('O seed de desenvolvimento não roda em produção.');
  }
  const { db, close } = createDb(env.DATABASE_URL);
  try {
    await semearDesenvolvimento(db, createPasswordHasher(), env.NODE_ENV);
  } finally {
    await close();
  }
  console.log('Dados de desenvolvimento prontos. Contas para entrar:');
  console.log(`  ${CONTAS_DEV.dono.email}    (administrador)  senha: ${SENHA_DEV}`);
  console.log(`  ${CONTAS_DEV.gerente.email}  (gerente)        senha: ${SENHA_DEV}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
