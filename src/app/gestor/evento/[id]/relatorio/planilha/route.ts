import { exigirMembro } from "@/lib/server/contexto";
import { carregarRelatorio } from "@/lib/server/relatorio";
import { relatorioEmCsv } from "@/lib/relatorio";

export async function GET(_: Request, ctx: RouteContext<"/gestor/evento/[id]/relatorio/planilha">) {
  const { id } = await ctx.params;
  const { db } = await exigirMembro();
  const dados = await carregarRelatorio(db, id);
  if (!dados) return new Response("Evento não encontrado.", { status: 404 });

  const nome = dados.evento.nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  return new Response(relatorioEmCsv(dados), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="relatorio-${nome || "bingo"}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
