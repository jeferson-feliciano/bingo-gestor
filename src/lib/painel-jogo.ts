import type { Grade, StatusVerificacao } from "@/lib/engine";

/** Identificação de uma cartela para as telas do gestor. */
export interface MetaCartela {
  cartelaId: string;
  codigo: string;
  serial: string | null;
  nome: string;
}

export interface AlertaPainel extends MetaCartela {
  tipo: "bingo_detectado" | "bingo_dormido";
  /** A própria pessoa apertou "BINGO!" no celular. */
  pedidoPeloCelular: boolean;
  instanciaId: string;
  rotulo: string;
  /** Número que fechou. */
  numero: number;
  fechadoNoSorteio: number;
}

export interface PremioPainel {
  posicao: number;
  descricao: string | null;
  /** Faz parte da última premiação feita (pode ser desfeito). */
  desfazivel: boolean;
  ganhador: (MetaCartela & { rotulo: string; numero: number | null }) | null;
}

export interface LinhaRankingPainel extends MetaCartela {
  faltam: number;
  marcados: number;
  rotulo: string;
  numerosFaltantes: number[];
  jaGanhou: boolean;
}

/** Tudo o que o painel de sorteio do gestor mostra sobre o jogo. */
export interface PainelJogo {
  status: "rascunho" | "em_andamento" | "encerrada";
  sorteios: number[];
  alertas: AlertaPainel[];
  premios: PremioPainel[];
  proximaPosicao: number | null;
  ranking: LinhaRankingPainel[];
  totalCartelas: number;
}

export interface CartelaConferida extends MetaCartela {
  grade: Grade;
  status: StatusVerificacao;
  mensagem: string;
  instancia: { id: string; rotulo: string; posicoes: [number, number][] } | null;
  faltam: number | null;
}

export type ResultadoAcaoJogo =
  | { ok: true; mensagem: string; painel: PainelJogo }
  | { ok: false; erro: string; painel?: PainelJogo }
  | { ok: false; empate: { numero: number; cartelas: (MetaCartela & { rotulo: string })[] }; painel: PainelJogo }
  | { ok: false; repetirPedras: string[]; erro: string };
