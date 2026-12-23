/**
 * Aceita só caminhos internos do próprio sistema para voltar depois do login.
 * Qualquer coisa que possa levar para outro site (`//outro.com`, `https://...`,
 * `/\outro.com`, `javascript:`) é descartada. Evita "redirecionamento aberto".
 */
export function safeNextPath(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length === 0 || value.length > 512) return undefined;
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return undefined;
  // Caracteres de controle (quebra de linha, tab) também servem para enganar navegadores.
  for (const char of value) {
    const code = char.charCodeAt(0);
    if (code < 0x20 || code === 0x7f) return undefined;
  }
  const caminho = value.split(/[?#]/, 1)[0] ?? '';
  // Não volta para as telas de entrada: seria um laço.
  if (caminho === '/entrar' || caminho.startsWith('/entrar/')) return undefined;
  return value;
}
