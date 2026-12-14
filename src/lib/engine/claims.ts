import { fechamentoDaInstancia, faltantes, indicePorNumero } from "./evaluate";
import { instanciasDe } from "./patterns";
import type { Cartela, EstadoRodada, Fechamento, RefInstancia } from "./types";

export type StatusVerificacao =
  | "bingo"
  | "dormido"
  | "nao_completo"
  | "ja_ganhou"
  | "rodada_encerrada";

export interface ResultadoVerificacao {
  status: StatusVerificacao;
  /** Instância vencedora (bingo) ou dormida. */
  instancia?: { id: string; rotulo: string };
  fechadoNoSorteio?: number;
  /** Para "nao_completo": quantos números faltam para a instância elegível mais próxima. */
  faltam?: number;
}

export const MENSAGEM_STATUS: Record<StatusVerificacao, string> = {
  bingo: "Bingo válido!",
  dormido: "Bingo dormido: o padrão fechou, mas não foi pedido antes do número seguinte.",
  nao_completo: "Ainda não foi bingo.",
  ja_ganhou: "Esta cartela já ganhou nesta rodada.",
  rodada_encerrada: "Todos os prêmios desta rodada já foram entregues.",
};

const chave = (r: RefInstancia) => `${r.cartelaId}::${r.instanciaId}`;

export function premiosRestantes(estado: EstadoRodada): number {
  return Math.max(0, estado.config.qtdPremios - estado.premiacoes.length);
}

export function rodadaFinalizada(estado: EstadoRodada): boolean {
  return premiosRestantes(estado) === 0;
}

/** Posição (1-based) do próximo prêmio a ser entregue. */
export function proximaPosicaoPremio(estado: EstadoRodada): number | null {
  return rodadaFinalizada(estado) ? null : estado.premiacoes.length + 1;
}

/** Uma instância fechada ainda está "acordada" (pode ser pedida)? */
export function dentroDaJanela(estado: EstadoRodada, fechadoNoSorteio: number): boolean {
  if (estado.config.modoDormido === "qualquer_momento") return true;
  return fechadoNoSorteio === estado.sorteios.length - 1;
}

export interface OpcoesVerificacao {
  /** Gestor decidiu "validar mesmo assim" um bingo dormido. */
  ignorarDormido?: boolean;
}

/**
 * Verifica uma cartela contra o estado atual da rodada.
 * Usa SOMENTE os números sorteados — nunca as marcações do participante.
 */
export function verificarCartela(
  estado: EstadoRodada,
  cartela: Cartela,
  opcoes: OpcoesVerificacao = {},
): ResultadoVerificacao {
  const { config } = estado;
  if (rodadaFinalizada(estado)) return { status: "rodada_encerrada" };

  const premiadasDaCartela = estado.premiacoes.filter((p) => p.cartelaId === cartela.id);
  if (!config.repetirGanhador && premiadasDaCartela.length > 0) return { status: "ja_ganhou" };

  const bloqueadas = new Set([...estado.premiacoes, ...estado.consumidas].map(chave));
  const indices = indicePorNumero(estado.sorteios);
  const sorteados = new Set(estado.sorteios);

  const elegiveis = instanciasDe(config.formato, config.padroes).filter(
    (inst) => !bloqueadas.has(chave({ cartelaId: cartela.id, instanciaId: inst.id })),
  );

  if (elegiveis.length === 0) return { status: "ja_ganhou" };

  let validas: { inst: (typeof elegiveis)[number]; f: number }[] = [];
  let dormidas: { inst: (typeof elegiveis)[number]; f: number }[] = [];
  let menorFalta = Infinity;

  for (const inst of elegiveis) {
    const f = fechamentoDaInstancia(cartela.grade, inst, indices);
    if (f === null) {
      menorFalta = Math.min(menorFalta, faltantes(cartela.grade, inst, sorteados).length);
    } else if (opcoes.ignorarDormido || dentroDaJanela(estado, f)) {
      validas.push({ inst, f });
    } else {
      dormidas.push({ inst, f });
    }
  }

  if (validas.length > 0) {
    // Prefere a que fechou primeiro (mais antiga), depois a ordem natural.
    validas = validas.sort((a, b) => a.f - b.f);
    const { inst, f } = validas[0];
    return { status: "bingo", instancia: { id: inst.id, rotulo: inst.rotulo }, fechadoNoSorteio: f };
  }
  if (dormidas.length > 0) {
    dormidas = dormidas.sort((a, b) => a.f - b.f);
    const { inst, f } = dormidas[0];
    return { status: "dormido", instancia: { id: inst.id, rotulo: inst.rotulo }, fechadoNoSorteio: f };
  }
  return { status: "nao_completo", faltam: menorFalta };
}

export type TipoAlerta = "bingo_detectado" | "bingo_dormido";

export interface Alerta extends Fechamento {
  tipo: TipoAlerta;
  rotulo: string;
}

/**
 * Alertas para o painel do gestor: cartelas com bingo válido agora
 * e cartelas cujo bingo ficou dormido no último número sorteado.
 */
export function alertasDoGestor(estado: EstadoRodada, cartelas: readonly Cartela[]): Alerta[] {
  const ultimo = estado.sorteios.length - 1;
  const out: Alerta[] = [];
  for (const cartela of cartelas) {
    const r = verificarCartela(estado, cartela);
    if (!r.instancia || r.fechadoNoSorteio === undefined) continue;
    const base = {
      cartelaId: cartela.id,
      instanciaId: r.instancia.id,
      rotulo: r.instancia.rotulo,
      fechadoNoSorteio: r.fechadoNoSorteio,
    };
    if (r.status === "bingo") out.push({ ...base, tipo: "bingo_detectado" });
    // Só alerta "dormido" no momento em que dormiu (fechou no penúltimo número).
    else if (r.status === "dormido" && r.fechadoNoSorteio === ultimo - 1) {
      out.push({ ...base, tipo: "bingo_dormido" });
    }
  }
  return out.sort((a, b) => a.fechadoNoSorteio - b.fechadoNoSorteio);
}

/**
 * Agrupa reclamações válidas para confirmação. Grupos em ordem de fechamento;
 * um grupo com mais de uma cartela é EMPATE (fecharam com o mesmo número).
 */
export function agruparReclamacoes(validas: readonly Fechamento[]): Fechamento[][] {
  const porSorteio = new Map<number, Map<string, Fechamento>>();
  for (const f of validas) {
    const grupo = porSorteio.get(f.fechadoNoSorteio) ?? new Map<string, Fechamento>();
    // Uma cartela participa uma vez por grupo (com a primeira instância informada).
    if (!grupo.has(f.cartelaId)) grupo.set(f.cartelaId, f);
    porSorteio.set(f.fechadoNoSorteio, grupo);
  }
  return [...porSorteio.entries()].sort(([a], [b]) => a - b).map(([, g]) => [...g.values()]);
}
