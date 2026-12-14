import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { nomeFormato, rotuloPadroes, type Padrao } from "@/lib/engine";
import { CAMPOS_FORMATO, formatoDoEvento } from "@/lib/formato-evento";
import { ROTULO_STATUS_RODADA } from "@/lib/rotulos";
import type { DadosRelatorio } from "@/lib/relatorio";
import { rotuloInstancia } from "./jogo";

const hora = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })
    : null;

/** Junta tudo o que aconteceu no evento: rodadas, números, ganhadores, desempates e exceções. */
export async function carregarRelatorio(db: SupabaseClient, eventId: string): Promise<DadosRelatorio | null> {
  const { data: ev } = await db.from("events").select(`id, nome, data, ${CAMPOS_FORMATO}`).eq("id", eventId).maybeSingle();
  if (!ev) return null;
  const formato = formatoDoEvento(ev);

  const { data: rodadas } = await db
    .from("rounds")
    .select("id, ordem, padroes, status, started_at, ended_at")
    .eq("event_id", eventId)
    .order("ordem");
  const ids = (rodadas ?? []).map((r) => r.id);

  const vazio = { data: [] as never[] };
  const [{ data: premios }, { data: draws }, { data: desempates }, { data: excecoes }, cartelas, participantes] =
    await Promise.all([
      ids.length
        ? db
            .from("prizes")
            .select(
              "round_id, posicao, descricao, winner_card_id, instancia, fechado_no_sorteio, awarded_at, cards(codigo_interno, serial, participants(nome))",
            )
            .in("round_id", ids)
            .order("posicao")
        : vazio,
      ids.length
        ? db.from("draws").select("round_id, numero, ordem").in("round_id", ids).eq("desfeito", false).order("ordem")
        : vazio,
      ids.length ? db.from("tiebreaks").select("round_id, posicao_premio, card_ids, pedras").in("round_id", ids) : vazio,
      ids.length
        ? db.from("claims").select("round_id, card_id").in("round_id", ids).eq("validado_excecao", true)
        : vazio,
      db.from("cards").select("id", { count: "exact", head: true }).eq("event_id", eventId),
      db.from("participants").select("id, nome, cards(id)").eq("event_id", eventId),
    ]);

  // Nome por cartela (para descrever desempates).
  const nomePorCartela = new Map<string, string>();
  for (const p of participantes.data ?? []) {
    for (const c of (p.cards as { id: string }[]) ?? []) nomePorCartela.set(c.id, p.nome);
  }

  return {
    evento: { nome: ev.nome, data: ev.data, formato: nomeFormato(formato) },
    totalCartelas: cartelas.count ?? 0,
    totalParticipantes: participantes.data?.length ?? 0,
    geradoEm: new Date().toISOString(),
    rodadas: (rodadas ?? []).map((r) => {
      const sorteios = (draws ?? []).filter((d) => d.round_id === r.id).map((d) => d.numero as number);
      return {
        ordem: r.ordem,
        tipoJogo: rotuloPadroes(r.padroes as Padrao[]),
        status: ROTULO_STATUS_RODADA[r.status as keyof typeof ROTULO_STATUS_RODADA],
        sorteios,
        inicio: hora(r.started_at),
        fim: hora(r.ended_at),
        premios: (premios ?? [])
          .filter((p) => p.round_id === r.id)
          .map((p) => {
            const card = p.cards as unknown as {
              codigo_interno: string;
              serial: string | null;
              participants: { nome: string } | null;
            } | null;
            const observacoes: string[] = [];
            const empate = (desempates ?? []).find(
              (t) => t.round_id === r.id && (t.card_ids as string[]).includes(p.winner_card_id ?? ""),
            );
            if (empate) {
              const pedras = empate.pedras as Record<string, number>;
              observacoes.push(
                `Desempate pela pedra: ${(empate.card_ids as string[])
                  .map((id) => `${nomePorCartela.get(id) ?? "?"} (${pedras[id]})`)
                  .join(" × ")}`,
              );
            }
            if ((excecoes ?? []).some((e) => e.round_id === r.id && e.card_id === p.winner_card_id)) {
              observacoes.push("Bingo pedido depois do tempo, validado pelo gestor");
            }
            return {
              posicao: p.posicao,
              descricao: p.descricao,
              ganhador: card?.participants?.nome ?? null,
              codigo: card?.codigo_interno ?? null,
              serial: card?.serial ?? null,
              padrao: p.instancia ? rotuloInstancia(formato, p.instancia) : null,
              numero: p.fechado_no_sorteio != null ? (sorteios[p.fechado_no_sorteio] ?? null) : null,
              ordemNumero: p.fechado_no_sorteio != null ? p.fechado_no_sorteio + 1 : null,
              horario: hora(p.awarded_at),
              observacoes,
            };
          }),
      };
    }),
  };
}
