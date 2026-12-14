import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ROTULO_PADRAO, type Formato, type Padrao } from "@/lib/engine";
import { exigirAdmin } from "@/lib/server/contexto";
import { carregarSorteios } from "@/lib/server/rodada";
import { ROTULO_DORMIDO, ROTULO_STATUS_RODADA } from "@/lib/rotulos";
import { PainelSorteio } from "./painel-sorteio";

export default function PaginaSorteio({ params }: PageProps<"/gestor/evento/[id]/rodada/[rid]">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
      <Suspense fallback={<p className="text-slate-500">Carregando...</p>}>
        <Sorteio params={params} />
      </Suspense>
    </main>
  );
}

async function Sorteio({ params }: { params: Promise<{ id: string; rid: string }> }) {
  const { id, rid } = await params;
  const { db } = await exigirAdmin();

  const { data: rodada } = await db
    .from("rounds")
    .select(
      "id, ordem, padrao, status, qtd_premios, modo_dormido, prizes(posicao, descricao, winner_card_id), events(id, nome, formato, tv_token)",
    )
    .eq("id", rid)
    .eq("event_id", id)
    .maybeSingle();
  if (!rodada) notFound();

  const evento = rodada.events as unknown as { id: string; nome: string; formato: Formato; tv_token: string };
  const premios = (rodada.prizes as { posicao: number; descricao: string | null; winner_card_id: string | null }[])
    .sort((a, b) => a.posicao - b.posicao);
  const proximo = premios.find((p) => !p.winner_card_id);
  const sorteios = await carregarSorteios(db, rid);
  const status = rodada.status as keyof typeof ROTULO_STATUS_RODADA;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href={`/gestor/evento/${evento.id}`} className="text-sm text-slate-500 hover:text-slate-900">
          ← {evento.nome}
        </Link>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-2xl font-bold">
            Rodada {rodada.ordem} · {ROTULO_PADRAO[rodada.padrao as Padrao]}
          </h1>
          <span className="text-sm text-slate-500">
            {ROTULO_STATUS_RODADA[status]} · {ROTULO_DORMIDO[rodada.modo_dormido as keyof typeof ROTULO_DORMIDO]}
          </span>
        </div>
        {status === "em_andamento" && (
          <p className="mt-1 font-medium text-emerald-700">
            {proximo
              ? `Valendo o ${proximo.posicao}º prêmio${proximo.descricao ? `: ${proximo.descricao}` : ""} (${rodada.qtd_premios} no total)`
              : "Todos os prêmios entregues."}
          </p>
        )}
      </div>

      <PainelSorteio
        roundId={rid}
        tvToken={evento.tv_token}
        formato={evento.formato}
        emAndamento={status === "em_andamento"}
        sorteiosIniciais={sorteios}
      />
    </div>
  );
}
