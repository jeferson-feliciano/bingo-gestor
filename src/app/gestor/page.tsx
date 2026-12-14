import Link from "next/link";
import { Suspense } from "react";
import { cx } from "@/components/ui";
import { exigirMembro } from "@/lib/server/contexto";
import { formatarData } from "@/lib/rotulos";

const STATUS_EVENTO: Record<string, string> = {
  preparacao: "Em preparação",
  em_andamento: "Em andamento",
  encerrado: "Encerrado",
};

export default function PaginaGestor() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 p-4 sm:p-6">
      <Suspense fallback={<p className="text-slate-500">Carregando...</p>}>
        <ListaEventos />
      </Suspense>
    </main>
  );
}

async function ListaEventos() {
  const { db, user, papel } = await exigirMembro();
  const { data: eventos } = await db
    .from("events")
    .select("id, nome, data, formato, status")
    .order("created_at", { ascending: false });

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Eventos</h1>
          <p className="text-sm text-slate-500">
            {user.email} · {papel === "admin" ? "Gestor" : "Auxiliar"}
          </p>
        </div>
        {papel === "admin" && (
          <Link href="/gestor/evento/novo" className={cx.botao}>
            + Novo evento
          </Link>
        )}
      </div>

      {!eventos?.length ? (
        <div className={`${cx.cartao} mt-6 text-center text-slate-500`}>
          Nenhum evento ainda. Crie o primeiro para começar.
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {eventos.map((e) => (
            <li key={e.id}>
              <Link
                href={`/gestor/evento/${e.id}`}
                className={`${cx.cartao} block transition hover:border-slate-400`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-lg font-semibold">{e.nome}</span>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold">
                    Bingo {e.formato}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {[formatarData(e.data), STATUS_EVENTO[e.status]].filter(Boolean).join(" · ")}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
