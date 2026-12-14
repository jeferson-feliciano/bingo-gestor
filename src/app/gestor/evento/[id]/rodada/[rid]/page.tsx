import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Padrao } from "@/lib/engine";
import { formatoDoEvento } from "@/lib/formato-evento";
import { exigirAdmin } from "@/lib/server/contexto";
import { carregarJogo, montarPainel } from "@/lib/server/jogo";
import { ROTULO_DORMIDO, ROTULO_STATUS_RODADA } from "@/lib/rotulos";
import { CabecalhoESorteio } from "./cabecalho-sorteio";

export default function PaginaSorteio({ params }: PageProps<"/gestor/evento/[id]/rodada/[rid]">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
      <Suspense fallback={<p className="text-apagado">Carregando rodada…</p>}>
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
      "id, ordem, padroes, status, modo_dormido, events(id, nome, tv_token, formato, numero_maximo, centro_livre)",
    )
    .eq("id", rid)
    .eq("event_id", id)
    .maybeSingle();
  if (!rodada) notFound();

  const ev = rodada.events as unknown as {
    id: string;
    nome: string;
    tv_token: string;
    formato: string;
    numero_maximo: number;
    centro_livre: boolean;
  };
  const evento = { id: ev.id, nome: ev.nome, tv_token: ev.tv_token, formato: formatoDoEvento(ev) };
  const jogo = await carregarJogo(db, rid);
  if (!jogo) notFound();
  const status = rodada.status as keyof typeof ROTULO_STATUS_RODADA;

  return (
    <CabecalhoESorteio
      evento={evento}
      ordem={rodada.ordem}
      padroes={rodada.padroes as Padrao[]}
      status={status}
      modoDormido={rodada.modo_dormido as keyof typeof ROTULO_DORMIDO}
      roundId={rid}
      painel={montarPainel(jogo)}
    />
  );
}
