import Link from "next/link";
import { Suspense } from "react";
import { IconeFormato } from "@/components/icone-formato";
import { cx } from "@/components/ui";
import { nomeFormato } from "@/lib/engine";
import { CAMPOS_FORMATO, formatoDoEvento } from "@/lib/formato-evento";
import { exigirMembro } from "@/lib/server/contexto";
import { formatarData } from "@/lib/rotulos";
import { nomeDeAcesso } from "@/lib/usuario";
import { ExcluirEvento } from "./excluir-evento";

const STATUS_EVENTO: Record<string, { texto: string; classe: string }> = {
  preparacao: { texto: "Em preparação", classe: "bg-nevoa text-apagado" },
  em_andamento: { texto: "Acontecendo agora", classe: "bg-letra-n/12 text-letra-n" },
  encerrado: { texto: "Encerrado", classe: "bg-nevoa text-apagado/80" },
};

export default function PaginaGestor() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
      <Suspense fallback={<p className="text-apagado">Carregando eventos…</p>}>
        <ListaEventos />
      </Suspense>
    </main>
  );
}

async function ListaEventos() {
  const { db, user, papel } = await exigirMembro();
  const { data: eventos } = await db
    .from("events")
    .select(`id, nome, data, status, ${CAMPOS_FORMATO}`)
    .order("created_at", { ascending: false });
  const admin = papel === "admin";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className={cx.titulo}>Seus eventos</h1>
          <p className="mt-1 break-all text-apagado">
            {nomeDeAcesso(user.email)}
            <span className="ml-2 inline-block break-normal rounded-full bg-papel px-2.5 py-0.5 text-xs font-semibold text-tinta ring-1 ring-traco">
              {admin ? "Gestor" : "Auxiliar"}
            </span>
          </p>
        </div>
        {admin && (
          <Link href="/gestor/evento/novo" className={cx.botao}>
            Novo evento
          </Link>
        )}
      </div>

      {!eventos?.length ? (
        <div className={`${cx.painel} flex flex-col items-start gap-4 p-8`}>
          <p className="text-xl font-bold">Nenhum evento por aqui ainda</p>
          <p className="max-w-md text-apagado">
            Um evento reúne as cartelas e as rodadas de um bingo. Crie o primeiro para começar a sortear.
          </p>
          {admin && (
            <Link href="/gestor/evento/novo" className={cx.botao}>
              Criar meu primeiro evento
            </Link>
          )}
        </div>
      ) : (
        <ul className={`${cx.painel} divide-y-[1.5px] divide-traco overflow-hidden`}>
          {eventos.map((e) => {
            const status = STATUS_EVENTO[e.status] ?? STATUS_EVENTO.preparacao;
            return (
              <li key={e.id} className="flex items-center gap-1 pr-3 transition-colors hover:bg-nevoa/60">
                <Link href={`/gestor/evento/${e.id}`} className="flex min-w-0 flex-1 items-center gap-4 py-4 pl-5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-campo bg-nevoa">
                    <IconeFormato formato={formatoDoEvento(e)} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg font-bold">{e.nome}</span>
                    <span className="block text-sm text-apagado">
                      {nomeFormato(formatoDoEvento(e))}
                      {e.data && <span className="ml-3">{formatarData(e.data)}</span>}
                    </span>
                  </span>
                  <span
                    className={`hidden shrink-0 rounded-full px-3 py-1 text-xs font-semibold sm:inline ${status.classe}`}
                  >
                    {status.texto}
                  </span>
                </Link>
                {admin && <ExcluirEvento eventId={e.id} nome={e.nome} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
