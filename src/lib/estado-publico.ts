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
    atualizadoEm: new Date().toISOString(),
  };
}
