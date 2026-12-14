import type { ConfigRodada, RefInstancia } from "./types";

export type ResultadoPedras =
  | { ok: true; ordem: string[] }
  | { ok: false; repetir: string[]; motivo: string };

/**
 * Ordena os empatados pela pedra tirada do globo (maior vence).
 * Pedras iguais exigem nova tirada entre quem empatou na pedra.
 */
export function ordenarPorPedras(pedras: Record<string, number>): ResultadoPedras {
  const entradas = Object.entries(pedras);
  const contagem = new Map<number, string[]>();
  for (const [id, pedra] of entradas) {
    contagem.set(pedra, [...(contagem.get(pedra) ?? []), id]);
  }
  const repetidas = [...contagem.values()].filter((ids) => ids.length > 1).flat();
  if (repetidas.length > 0) {
    return { ok: false, repetir: repetidas, motivo: "Pedras iguais: tirar novamente entre esses participantes." };
  }
  return { ok: true, ordem: entradas.sort(([, a], [, b]) => b - a).map(([id]) => id) };
}

export interface ResultadoDesempate {
  /** Novas premiações, na ordem dos prêmios. */
  premiacoes: RefInstancia[];
  /** Instâncias que perderam e não valem mais (modo "volta ao jogo" ou sem prêmio sobrando). */
  consumidas: RefInstancia[];
}

/**
 * Aplica o resultado de um desempate.
 * @param ordem cartelas na ordem de classificação (1º = vencedor)
 * @param instanciaPorCartela instância usada por cada cartela no empate
 */
export function aplicarDesempate(
  config: ConfigRodada,
  premiosRestantes: number,
  ordem: readonly string[],
  instanciaPorCartela: Record<string, string>,
): ResultadoDesempate {
  const ref = (cartelaId: string): RefInstancia => ({
    cartelaId,
    instanciaId: instanciaPorCartela[cartelaId],
  });
  if (premiosRestantes <= 0 || ordem.length === 0) {
    return { premiacoes: [], consumidas: ordem.map(ref) };
  }
  const qtdPremiados = config.modoEmpate === "leva_proximo" ? Math.min(premiosRestantes, ordem.length) : 1;
  return {
    premiacoes: ordem.slice(0, qtdPremiados).map(ref),
    consumidas: ordem.slice(qtdPremiados).map(ref),
  };
}
