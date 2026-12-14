import type { ModoDormido, ModoEmpate } from "@/lib/engine";

export const ROTULO_DORMIDO: Record<ModoDormido, string> = {
  ate_proximo_numero: "Vale até o próximo número",
  qualquer_momento: "Vale a qualquer momento",
};

export const AVISO_DORMIDO_TV: Record<ModoDormido, string> = {
  ate_proximo_numero: "Peça o bingo antes do próximo número!",
  qualquer_momento: "O bingo vale a qualquer momento da rodada.",
};

export const ROTULO_EMPATE: Record<ModoEmpate, string> = {
  volta_ao_jogo: "Perdedor do desempate volta ao jogo",
  leva_proximo: "Perdedor do desempate leva o próximo prêmio",
};

export const ROTULO_STATUS_RODADA = {
  rascunho: "Não iniciada",
  em_andamento: "Em andamento",
  encerrada: "Encerrada",
} as const;

export function formatarData(iso: string | null): string {
  if (!iso) return "";
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}
