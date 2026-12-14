import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { montarEstadoPublico, type EstadoPublico } from "@/lib/estado-publico";
import type { Formato } from "@/lib/engine";

const CAMPOS_RODADA = "id, event_id, ordem, padroes, status, qtd_premios, modo_dormido";

/** Números sorteados (não desfeitos) de uma rodada, na ordem. */
export async function carregarSorteios(db: SupabaseClient, roundId: string): Promise<number[]> {
  const { data, error } = await db
    .from("draws")
    .select("numero, ordem")
    .eq("round_id", roundId)
    .eq("desfeito", false)
    .order("ordem", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((d) => d.numero as number);
}

/**
 * Estado público de um evento: rodada em andamento ou, se não houver,
 * a última encerrada (para a TV continuar mostrando o resultado).
 */
export async function carregarEstadoPublico(
  db: SupabaseClient,
  evento: { id: string; nome: string; formato: Formato },
): Promise<EstadoPublico> {
  const { data: rodadas, error } = await db
    .from("rounds")
    .select(CAMPOS_RODADA)
    .eq("event_id", evento.id)
    .order("ordem", { ascending: false });
  if (error) throw error;

  const rodada =
    rodadas?.find((r) => r.status === "em_andamento") ??
    rodadas?.find((r) => r.status === "encerrada") ??
    null;

  if (!rodada) return montarEstadoPublico(evento, null, [], []);

  const [sorteios, { data: premios }] = await Promise.all([
    carregarSorteios(db, rodada.id),
    db
      .from("prizes")
      .select("posicao, descricao, winner_card_id, awarded_at, ganhador:cards(participants(nome))")
      .eq("round_id", rodada.id),
  ]);

  return montarEstadoPublico(evento, rodada, sorteios, (premios ?? []) as unknown as Parameters<typeof montarEstadoPublico>[3]);
}
