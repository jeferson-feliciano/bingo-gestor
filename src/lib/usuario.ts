/**
 * Login por nome de usuário.
 *
 * O Supabase Auth só entra com e-mail. Quem não tem e-mail recebe um endereço interno derivado
 * do nome de usuário, num domínio reservado (.invalid nunca recebe mensagens).
 */
export const DOMINIO_USUARIO = "usuarios.bingo-gestor.invalid";

/** 3 a 30 caracteres: letras sem acento, números, ponto, hífen ou sublinhado; começa com letra ou número. */
export const REGRA_USUARIO = /^[a-z0-9][a-z0-9._-]{2,29}$/;

export const MENSAGEM_USUARIO =
  "O nome de usuário precisa ter de 3 a 30 caracteres: letras sem acento, números, ponto, hífen ou sublinhado.";

/** "Maria.Silva " → "maria.silva". */
export function normalizarUsuario(texto: string): string {
  return texto.trim().toLowerCase();
}

/** O que a pessoa digitou no campo "Usuário ou e-mail" vira o e-mail usado no login. */
export function emailDeLogin(texto: string): string {
  const t = texto.trim().toLowerCase();
  return t.includes("@") ? t : `${t}@${DOMINIO_USUARIO}`;
}

/** Devolve o nome de usuário se o e-mail for interno; senão, null. */
export function usuarioDoEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const sufixo = `@${DOMINIO_USUARIO}`;
  return email.toLowerCase().endsWith(sufixo) ? email.slice(0, -sufixo.length) : null;
}

/** Como mostrar a pessoa: o usuário, se tiver; senão o e-mail. */
export function nomeDeAcesso(email: string | null | undefined, usuario?: string | null): string | null {
  return usuario ?? usuarioDoEmail(email) ?? email ?? null;
}
