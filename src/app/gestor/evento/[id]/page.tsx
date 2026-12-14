import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cx } from "@/components/ui";
import { ROTULO_PADRAO, type Formato, type Padrao } from "@/lib/engine";
import { exigirMembro } from "@/lib/server/contexto";
import {
  formatarData,
  ROTULO_DORMIDO,
  ROTULO_EMPATE,
  ROTULO_STATUS_RODADA,
} from "@/lib/rotulos";
import { FormEvento } from "../form-evento";
import { AcoesRodada } from "./acoes-rodada";
import { FormRodada } from "./form-rodada";
import { LinkTV } from "./link-tv";

export default function PaginaEvento({ params }: PageProps<"/gestor/evento/[id]">) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 p-4 sm:p-6">
      <Link href="/gestor" className="text-sm text-slate-500 hover:text-slate-900">
        ← Eventos
      </Link>
      <Suspense fallback={<p className="mt-4 text-slate-500">Carregando...</p>}>
        <DetalheEvento params={params} />
      </Suspense>
    </main>
  );
}

const COR_STATUS = {
  rascunho: "bg-slate-100 text-slate-700",
  em_andamento: "bg-emerald-100 text-emerald-800",
  encerrada: "bg-slate-200 text-slate-500",
} as const;

async function DetalheEvento({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, papel } = await exigirMembro();
  const admin = papel === "admin";

  const [{ data: evento }, { data: rodadas }, { count: qtdCartelas }] = await Promise.all([
    db
      .from("events")
      .select("id, nome, data, formato, formato_travado, cartela_digital, aviso_marcacao, tv_token")
      .eq("id", id)
      .maybeSingle(),
    db
      .from("rounds")
      .select(
        "id, ordem, padrao, status, qtd_premios, repetir_ganhador, modo_dormido, modo_empate, prizes(posicao, descricao)",
      )
      .eq("event_id", id)
      .order("ordem", { ascending: true }),
    db.from("cards").select("id", { count: "exact", head: true }).eq("event_id", id),
  ]);
  if (!evento) notFound();
  const formato = evento.formato as Formato;

  return (
    <div className="mt-2 flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{evento.nome}</h1>
          <p className="text-sm text-slate-500">
            {[formatarData(evento.data), `Bingo ${formato}`, `${qtdCartelas ?? 0} cartelas`]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <LinkTV tvToken={evento.tv_token} />
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Rodadas</h2>
        {!rodadas?.length ? (
          <div className={`${cx.cartao} text-slate-500`}>
            Nenhuma rodada criada. {admin && "Use o formulário abaixo para criar a primeira."}
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {rodadas.map((r) => {
              const premios = (r.prizes as { posicao: number; descricao: string | null }[])
                .sort((a, b) => a.posicao - b.posicao)
                .filter((p) => p.descricao);
              const status = r.status as keyof typeof ROTULO_STATUS_RODADA;
              return (
                <li key={r.id} className={`${cx.cartao} flex flex-wrap items-start justify-between gap-4`}>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg font-bold">Rodada {r.ordem}</span>
                      <span className="font-semibold text-slate-700">
                        · {ROTULO_PADRAO[r.padrao as Padrao]}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${COR_STATUS[status]}`}>
                        {ROTULO_STATUS_RODADA[status]}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {r.qtd_premios} {r.qtd_premios === 1 ? "prêmio" : "prêmios"}
                      {r.repetir_ganhador ? " · pode repetir ganhador" : ""}
                      {" · "}
                      {ROTULO_DORMIDO[r.modo_dormido as keyof typeof ROTULO_DORMIDO]}
                      {r.qtd_premios > 1 &&
                        ` · ${ROTULO_EMPATE[r.modo_empate as keyof typeof ROTULO_EMPATE]}`}
                    </p>
                    {premios.length > 0 && (
                      <ol className="mt-2 text-sm text-slate-600">
                        {premios.map((p) => (
                          <li key={p.posicao}>
                            <span className="font-semibold">{p.posicao}º</span> {p.descricao}
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                  {admin && <AcoesRodada eventId={evento.id} roundId={r.id} status={status} />}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {admin && (
        <section className={cx.cartao}>
          <h2 className="mb-4 text-lg font-semibold">Nova rodada</h2>
          <FormRodada eventId={evento.id} formato={formato} />
        </section>
      )}

      {admin && (
        <details className={cx.cartao}>
          <summary className="cursor-pointer text-lg font-semibold">Configurações do evento</summary>
          <div className="mt-4">
            <FormEvento evento={{ ...evento, formato }} />
          </div>
        </details>
      )}
    </div>
  );
}
