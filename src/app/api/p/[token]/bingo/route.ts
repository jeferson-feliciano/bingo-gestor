import { MENSAGEM_STATUS, verificarCartela, type ResultadoVerificacao } from "@/lib/engine";
import { carregarJogo } from "@/lib/server/jogo";
import { avisarMudanca } from "@/lib/server/tempo-real";
import { criarClienteAdmin } from "@/lib/supabase/admin";

export interface RespostaBingo {
  status: ResultadoVerificacao["status"] | "sem_rodada";
  mensagem: string;
  codigo?: string;
  rotulo?: string;
}

const PRIORIDADE: Record<ResultadoVerificacao["status"], number> = {
  bingo: 0,
  dormido: 1,
  nao_completo: 2,
  ja_ganhou: 3,
  rodada_encerrada: 4,
};

/**
 * O participante apertou "BINGO!" no celular. O servidor confere todas as cartelas
 * dele com os números sorteados (nunca com as marcações) e avisa o gestor se for válido.
 */
export async function POST(_: Request, ctx: RouteContext<"/api/p/[token]/bingo">) {
  const { token } = await ctx.params;
  const responder = (r: RespostaBingo, status = 200) =>
    Response.json(r, { status, headers: { "Cache-Control": "no-store" } });

  if (!/^[a-f0-9]{64}$/.test(token)) return responder({ status: "sem_rodada", mensagem: "Link inválido." }, 404);
  const db = criarClienteAdmin();

  const { data: p } = await db
    .from("participants")
    .select("id, organization_id, event_id, token_revogado, cards(id)")
    .eq("access_token", token)
    .maybeSingle();
  if (!p || p.token_revogado) return responder({ status: "sem_rodada", mensagem: "Link inválido." }, 404);

  const { data: rodada } = await db
    .from("rounds")
    .select("id")
    .eq("event_id", p.event_id)
    .eq("status", "em_andamento")
    .maybeSingle();
  if (!rodada) return responder({ status: "sem_rodada", mensagem: "Nenhuma rodada em andamento agora." });

  const jogo = await carregarJogo(db, rodada.id);
  if (!jogo) return responder({ status: "sem_rodada", mensagem: "Nenhuma rodada em andamento agora." });

  const minhas = new Set((p.cards as { id: string }[]).map((c) => c.id));
  const resultados = jogo.cartelas
    .filter((c) => minhas.has(c.id))
    .map((c) => ({ c, r: verificarCartela(jogo.estado, c) }))
    .sort((a, b) => PRIORIDADE[a.r.status] - PRIORIDADE[b.r.status] || (a.r.faltam ?? 99) - (b.r.faltam ?? 99));
  const melhor = resultados[0];
  if (!melhor) return responder({ status: "nao_completo", mensagem: "Você ainda não tem cartela nesta rodada." });

  const { c, r } = melhor;
  if (r.status === "bingo") {
    const { count } = await db
      .from("claims")
      .select("id", { count: "exact", head: true })
      .eq("round_id", rodada.id)
      .eq("card_id", c.id)
      .eq("status", "pendente");
    if (!count) {
      await db.from("claims").insert({
        organization_id: p.organization_id,
        round_id: rodada.id,
        card_id: c.id,
        instancia: r.instancia?.id ?? null,
        fechado_no_sorteio: r.fechadoNoSorteio ?? null,
        origem: "botao",
        status: "pendente",
      });
      await avisarMudanca(jogo.evento.tvToken);
    }
    return responder({
      status: "bingo",
      mensagem: "Bingo enviado! Mostre sua cartela ao gestor para a conferência.",
      codigo: c.codigo,
      rotulo: r.instancia?.rotulo,
    });
  }

  return responder({
    status: r.status,
    mensagem:
      r.status === "nao_completo"
        ? `Ainda não foi bingo. Falta${r.faltam === 1 ? "" : "m"} ${r.faltam} número${r.faltam === 1 ? "" : "s"}.`
        : MENSAGEM_STATUS[r.status],
    codigo: c.codigo,
    rotulo: r.instancia?.rotulo,
  });
}
