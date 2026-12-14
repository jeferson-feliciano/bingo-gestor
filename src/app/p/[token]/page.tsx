import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { dadosDoParticipante } from "@/lib/server/participante";
import { TelaParticipante } from "./tela-participante";

export const metadata: Metadata = {
  title: "Minha cartela · Bingo",
  robots: { index: false, follow: false },
};

export default function PaginaParticipante({ params }: PageProps<"/p/[token]">) {
  return (
    <Suspense fallback={<p className="p-6 text-apagado">Abrindo sua cartela…</p>}>
      <Conteudo params={params} />
    </Suspense>
  );
}

async function Conteudo({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const dados = await dadosDoParticipante(token);
  if (!dados) notFound();
  return <TelaParticipante token={token} inicial={dados} />;
}
