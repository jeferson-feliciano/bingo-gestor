import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { cx } from "@/components/ui";
import { exigirMembro } from "@/lib/server/contexto";
import { ListaCartelas, type ParticipanteComCartelas } from "./lista-cartelas";

export default function PaginaCartelas({ params }: PageProps<"/gestor/evento/[id]/cartelas">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
      <Suspense fallback={<p className="text-apagado">Carregando cartelas…</p>}>
        <Conteudo params={params} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, papel } = await exigirMembro();
  const [{ data: evento }, { data: participantes }] = await Promise.all([
    db.from("events").select("id, nome, cartela_digital").eq("id", id).maybeSingle(),
    db
      .from("participants")
      .select("id, nome, access_token, cards(codigo_interno, serial, created_at)")
      .eq("event_id", id)
      .order("nome"),
  ]);
  if (!evento) notFound();

  const lista: ParticipanteComCartelas[] = (participantes ?? []).map((p) => ({
    id: p.id,
    nome: p.nome,
    token: p.access_token,
    cartelas: (p.cards as { codigo_interno: string; serial: string | null; created_at: string }[])
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((c) => ({ codigo: c.codigo_interno, serial: c.serial })),
  }));
  const total = lista.reduce((s, p) => s + p.cartelas.length, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href={`/gestor/evento/${id}`} className={cx.voltar}>
            Voltar para {evento.nome}
          </Link>
          <h1 className={`${cx.titulo} mt-2`}>Cartelas</h1>
          <p className="mt-1 text-apagado">
            {total} {total === 1 ? "cartela" : "cartelas"} de {lista.length}{" "}
            {lista.length === 1 ? "participante" : "participantes"}
          </p>
        </div>
        <Link href={`/gestor/evento/${id}/cartelas/nova`} className={cx.botaoAzul}>
          Cadastrar cartela
        </Link>
      </div>
      <ListaCartelas
        eventId={id}
        participantes={lista}
        cartelaDigital={evento.cartela_digital}
        podeExcluir={papel === "admin"}
      />
    </div>
  );
}
