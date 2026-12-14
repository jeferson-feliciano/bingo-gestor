import { estadoDaTV } from "@/lib/server/tv";

export async function GET(_: Request, ctx: RouteContext<"/api/tv/[token]">) {
  const { token } = await ctx.params;
  const estado = await estadoDaTV(token);
  if (!estado) return Response.json({ erro: "Link da TV inválido." }, { status: 404 });
  return Response.json(estado, { headers: { "Cache-Control": "no-store" } });
}
