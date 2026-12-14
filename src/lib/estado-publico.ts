import { rotuloPadroes, type Formato, type ModoDormido, type Padrao } from "@/lib/engine";

/** Estado da rodada exibido na TV (sem dados internos nem tokens). */
export interface EstadoPublico {
  evento: { nome: string; formato: Formato };
  rodada: {
    id: string;
    ordem: number;
    padroes: Padrao[];
    rotuloPadrao: string;
    status: "rascunho" | "em_andamento" | "encerrada";
    qtdPremios: number;
    modoDormido: ModoDormido;
    premioDaVez: { posicao: number; descricao: string | null } | null;
  } | null;
  /** Números sorteados na ordem. */
  sorteios: number[];
  /** Ganhadores da rodada mostrada, na ordem dos prêmios. */
  ganhadores: { posicao: number; descricao: string | null; nome: string; em: string }[];
  atualizadoEm: string;
}

interface LinhaRodada {
  id: string;
  ordem: number;
  padroes: Padrao[];
  status: "rascunho" | "em_andamento" | "encerrada";
  qtd_premios: number;
  modo_dormido: ModoDormido;
}

interface LinhaPremio {
  posicao: number;
  descricao: string | null;
  winner_card_id: string | null;
  awarded_at?: string | null;
  ganhador?: { participants: { nome: string } | null } | null;
}

export function montarEstadoPublico(
  evento: { nome: string; formato: Formato },
  rodada: LinhaRodada | null,
  sorteios: number[],
  premios: LinhaPremio[],
): EstadoPublico {
  let premioDaVez: { posicao: number; descricao: string | null } | null = null;
  if (rodada) {
    const proximo = [...premios]
      .sort((a, b) => a.posicao - b.posicao)
      .find((p) => !p.winner_card_id);
    premioDaVez = proximo ? { posicao: proximo.posicao, descricao: proximo.descricao } : null;
  }
  return {
    evento,
    rodada: rodada && {
      id: rodada.id,
      ordem: rodada.ordem,
      padroes: rodada.padroes,
      rotuloPadrao: rotuloPadroes(rodada.padroes),
      status: rodada.status,
      qtdPremios: rodada.qtd_premios,
      modoDormido: rodada.modo_dormido,
      premioDaVez,
    },
    sorteios,
    ganhadores: premios
      .filter((p) => p.winner_card_id)
      .sort((a, b) => a.posicao - b.posicao)
      .map((p) => ({
        posicao: p.posicao,
        descricao: p.descricao,
        nome: p.ganhador?.participants?.nome ?? "Ganhador",
        em: p.awarded_at ?? "",
      })),
    atualizadoEm: new Date().toISOString(),
  };
}
