import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cx } from "@/components/ui";
import { CAMPOS_FORMATO, formatoDoEvento } from "@/lib/formato-evento";
import { exigirMembro } from "@/lib/server/contexto";
import { carregarRelatorio } from "@/lib/server/relatorio";
import { VisaoRelatorio } from "./visao-relatorio";

export default function PaginaRelatorio({ params }: PageProps<"/gestor/evento/[id]/relatorio">) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
      <Suspense fallback={<p className="text-apagado">Montando relatório…</p>}>
        <Conteudo params={params} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await exigirMembro();
  const [dados, { data: ev }] = await Promise.all([
    carregarRelatorio(db, id),
    db.from("events").select(CAMPOS_FORMATO).eq("id", id).maybeSingle(),
  ]);
  if (!dados || !ev) notFound();
  return (
    <>
      <Link href={`/gestor/evento/${id}`} className={`${cx.voltar} print:hidden`}>
        Voltar para {dados.evento.nome}
      </Link>
      <div className="mt-2">
        <VisaoRelatorio dados={dados} eventId={id} formato={formatoDoEvento(ev)} />
      </div>
    </>
  );
}
