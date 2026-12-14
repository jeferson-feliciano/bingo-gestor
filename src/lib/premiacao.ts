/** Regras de "desfazer premiação" (sem acesso a dados). */

export interface PremioGravado {
  posicao: number;
  winner_card_id: string | null;
  awarded_at: string | null;
}

/**
 * Prêmios do lote mais recente: todos os que foram entregues na mesma confirmação
 * (um ganhador sozinho, ou vários de um mesmo desempate no modo "leva o próximo").
 */
export function loteMaisRecente<T extends PremioGravado>(premios: readonly T[]): T[] {
  const entregues = premios.filter((p) => p.winner_card_id && p.awarded_at);
  if (!entregues.length) return [];
  const ultimo = entregues.reduce((a, b) => (b.awarded_at! > a.awarded_at! ? b : a)).awarded_at;
  return entregues.filter((p) => p.awarded_at === ultimo).sort((a, b) => a.posicao - b.posicao);
}

/** A rodada foi encerrada pelo próprio lote (encerramento automático no último prêmio)? */
export function encerradaPeloLote(endedAt: string | null, awardedAt: string | null, toleranciaMs = 15000): boolean {
  if (!endedAt || !awardedAt) return false;
  const diferenca = Date.parse(endedAt) - Date.parse(awardedAt);
  return diferenca >= 0 && diferenca <= toleranciaMs;
}
