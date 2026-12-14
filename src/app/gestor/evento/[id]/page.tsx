import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cx } from "@/components/ui";
import { CAMPOS_FORMATO, formatoDoEvento } from "@/lib/formato-evento";
import { exigirMembro } from "@/lib/server/contexto";
import { VisaoEvento, type DadosRodada } from "./visao-evento";

export default function PaginaEvento({ params }: PageProps<"/gestor/evento/[id]">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
      <Link href="/gestor" className={cx.voltar}>
        Voltar para eventos
      </Link>
      <div className="mt-2">
        <Suspense fallback={<p className="text-apagado">Carregando evento…</p>}>
          <DetalheEvento params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function DetalheEvento({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, papel } = await exigirMembro();

  const [{ data: evento }, { data: rodadas }, { count: qtdCartelas }] = await Promise.all([
    db
      .from("events")
      .select(`id, nome, data, ${CAMPOS_FORMATO}, formato_travado, cartela_digital, aviso_marcacao, tv_token`)
      .eq("id", id)
      .maybeSingle(),
    db
      .from("rounds")
      .select(
        "id, ordem, padroes, status, qtd_premios, repetir_ganhador, modo_dormido, modo_empate, prizes(posicao, descricao)",
      )
      .eq("event_id", id)
      .order("ordem", { ascending: true }),
    db.from("cards").select("id", { count: "exact", head: true }).eq("event_id", id),
  ]);
  if (!evento) notFound();

  return (
    <VisaoEvento
      evento={{ ...evento, formato: formatoDoEvento(evento) }}
      rodadas={(rodadas ?? []).map(({ prizes, ...r }) => ({ ...r, premios: prizes }) as DadosRodada)}
      qtdCartelas={qtdCartelas ?? 0}
      admin={papel === "admin"}
    />
  );
}
