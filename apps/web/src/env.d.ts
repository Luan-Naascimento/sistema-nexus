/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Chave pública do Cloudflare Turnstile. Sem ela, só desenvolvimento funciona. */
  readonly VITE_TURNSTILE_SITE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
