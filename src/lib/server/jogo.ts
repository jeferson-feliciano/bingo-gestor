import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  alertasDoGestor,
  instanciaPorId,
  padraoPorInstancia,
  proximaPosicaoPremio,
  ranking,
  type Cartela,
  type EstadoRodada,
  type Formato,
  type Grade,
  type ModoDormido,
  type ModoEmpate,
  type Padrao,
  type RefInstancia,
} from "@/lib/engine";
import { formatoDoEvento } from "@/lib/formato-evento";
import type { MetaCartela, PainelJogo } from "@/lib/painel-jogo";
import { loteMaisRecente } from "@/lib/premiacao";
import { carregarSorteios } from "./rodada";

export interface CartelaJogo extends Cartela, MetaCartela {}

export interface Jogo {
  rodada: {
    id: string;
    eventId: string;
    status: "rascunho" | "em_andamento" | "encerrada";
    qtdPremios: number;
    endedAt: string | null;
  };
  evento: { id: string; tvToken: string };
  formato: Formato;
  estado: EstadoRodada;
  cartelas: CartelaJogo[];
  /** Cartelas com pedido de bingo pelo celular ainda não conferido. */
  pedidosCelular: Set<string>;
  premios: {
    posicao: number;
    descricao: string | null;
    winner_card_id: string | null;
    instancia: string | null;
    fechado_no_sorteio: number | null;
    awarded_at: string | null;
  }[];
}

/** Carrega do banco tudo o que o motor precisa para avaliar a rodada. */
export async function carregarJogo(db: SupabaseClient, roundId: string): Promise<Jogo | null> {
  const { data: r } = await db
    .from("rounds")
    .select(
      "id, event_id, status, ended_at, padroes, qtd_premios, repetir_ganhador, modo_dormido, modo_empate, events(id, tv_token, formato, numero_maximo, centro_livre)",
    )
    .eq("id", roundId)
    .maybeSingle();
  if (!r) return null;
  const ev = r.events as unknown as {
    id: string;
    tv_token: string;
    formato: string;
    numero_maximo: number;
    centro_livre: boolean;
  };
  const formato = formatoDoEvento(ev);

  const [sorteios, { data: premios }, { data: consumidas }, { data: cards }, { data: pedidos }] = await Promise.all([
    carregarSorteios(db, roundId),
    db
      .from("prizes")
      .select("posicao, descricao, winner_card_id, instancia, fechado_no_sorteio, awarded_at")
      .eq("round_id", roundId)
      .order("posicao"),
    db.from("consumed_instances").select("card_id, instancia").eq("round_id", roundId),
    db.from("cards").select("id, codigo_interno, serial, grade, participants(nome)").eq("event_id", ev.id),
    db.from("claims").select("card_id").eq("round_id", roundId).eq("origem", "botao").eq("status", "pendente"),
  ]);

  const listaPremios = premios ?? [];
  const premiacoes: RefInstancia[] = listaPremios
    .filter((p) => p.winner_card_id && p.instancia)
    .map((p) => ({ cartelaId: p.winner_card_id!, instanciaId: p.instancia! }));

  return {
    rodada: { id: r.id, eventId: r.event_id, status: r.status, qtdPremios: r.qtd_premios, endedAt: r.ended_at },
    evento: { id: ev.id, tvToken: ev.tv_token },
    formato,
    estado: {
      config: {
        formato,
        padroes: r.padroes as Padrao[],
        qtdPremios: r.qtd_premios,
        repetirGanhador: r.repetir_ganhador,
        modoDormido: r.modo_dormido as ModoDormido,
        modoEmpate: r.modo_empate as ModoEmpate,
      },
      sorteios,
      premiacoes,
      consumidas: (consumidas ?? []).map((c) => ({ cartelaId: c.card_id, instanciaId: c.instancia })),
    },
    cartelas: (cards ?? []).map((c) => ({
      id: c.id,
      cartelaId: c.id,
      grade: c.grade as Grade,
      codigo: c.codigo_interno,
      serial: c.serial,
      nome: (c.participants as unknown as { nome: string } | null)?.nome ?? "Sem nome",
    })),
    pedidosCelular: new Set((pedidos ?? []).map((p) => p.card_id as string)),
    premios: listaPremios,
  };
}

export function meta(c: CartelaJogo): MetaCartela {
  return { cartelaId: c.id, codigo: c.codigo, serial: c.serial, nome: c.nome };
}

export function rotuloInstancia(formato: Formato, instanciaId: string): string {
  return instanciaPorId(formato, padraoPorInstancia(instanciaId), instanciaId)?.rotulo ?? instanciaId;
}

/** Monta a visão do painel do gestor: alertas, prêmios e ranking. */
export function montarPainel(jogo: Jogo): PainelJogo {
  const { estado, cartelas, formato } = jogo;
  const porId = new Map(cartelas.map((c) => [c.id, c]));
  const emAndamento = jogo.rodada.status === "em_andamento";
  const proxima = proximaPosicaoPremio(estado);

  const alertas =
    emAndamento && proxima !== null
      ? alertasDoGestor(estado, cartelas).map((a) => ({
          ...meta(porId.get(a.cartelaId)!),
          tipo: a.tipo,
          pedidoPeloCelular: jogo.pedidosCelular.has(a.cartelaId),
          instanciaId: a.instanciaId,
          rotulo: a.rotulo,
          numero: estado.sorteios[a.fechadoNoSorteio],
          fechadoNoSorteio: a.fechadoNoSorteio,
        }))
      : [];

  const ganhadoras = new Set(estado.premiacoes.map((p) => p.cartelaId));
  const desfaziveis = new Set(loteMaisRecente(jogo.premios).map((p) => p.posicao));
  const linhas = cartelas.length ? ranking(cartelas, formato, estado.config.padroes, estado.sorteios) : [];

  return {
    status: jogo.rodada.status,
    sorteios: estado.sorteios,
    alertas,
    premios: jogo.premios.map((p) => {
      const c = p.winner_card_id ? porId.get(p.winner_card_id) : undefined;
      return {
        posicao: p.posicao,
        descricao: p.descricao,
        desfazivel: desfaziveis.has(p.posicao),
        ganhador: c
          ? {
              ...meta(c),
              rotulo: p.instancia ? rotuloInstancia(formato, p.instancia) : "",
              numero: p.fechado_no_sorteio != null ? (estado.sorteios[p.fechado_no_sorteio] ?? null) : null,
            }
          : null,
      };
    }),
    proximaPosicao: proxima,
    ranking: linhas.slice(0, 30).map((l) => ({
      ...meta(porId.get(l.cartelaId)!),
      faltam: l.faltam,
      marcados: l.marcados,
      rotulo: l.instanciaMaisProxima.rotulo,
      numerosFaltantes: l.numerosFaltantes,
      jaGanhou: ganhadoras.has(l.cartelaId),
    })),
    totalCartelas: cartelas.length,
  };
}
