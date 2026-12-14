import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cx } from "@/components/ui";
import { detalheFormato, nomeFormato } from "@/lib/engine";
import { CAMPOS_FORMATO, formatoDoEvento } from "@/lib/formato-evento";
import { exigirMembro } from "@/lib/server/contexto";
import { CadastroCartela } from "./cadastro-cartela";

export default function PaginaNovaCartela({ params }: PageProps<"/gestor/evento/[id]/cartelas/nova">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
      <Suspense fallback={<p className="text-apagado">Carregando…</p>}>
        <Conteudo params={params} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await exigirMembro();
  const [{ data: evento }, { data: participantes }] = await Promise.all([
    db.from("events").select(`id, nome, ${CAMPOS_FORMATO}`).eq("id", id).maybeSingle(),
    db.from("participants").select("id, nome").eq("event_id", id).order("nome"),
  ]);
  if (!evento) notFound();
  const formato = formatoDoEvento(evento);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href={`/gestor/evento/${id}/cartelas`} className={cx.voltar}>
          Voltar para as cartelas
        </Link>
        <h1 className={`${cx.titulo} mt-2`}>Nova cartela</h1>
        <p className="mt-1 text-apagado">
          {evento.nome}
          <span className="ml-3">{nomeFormato(formato)}</span>
        </p>
        <p className="mt-1 text-sm text-apagado">{detalheFormato(formato)}</p>
      </div>
      <CadastroCartela eventId={id} formato={formato} participantes={participantes ?? []} />
    </div>
  );
}
