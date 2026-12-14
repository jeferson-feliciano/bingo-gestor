import { dadosDoParticipante } from "@/lib/server/participante";

export async function GET(_: Request, ctx: RouteContext<"/api/p/[token]">) {
  const { token } = await ctx.params;
  const dados = await dadosDoParticipante(token);
  if (!dados) return Response.json({ erro: "Link inválido." }, { status: 404 });
  return Response.json(dados, { headers: { "Cache-Control": "no-store" } });
}
