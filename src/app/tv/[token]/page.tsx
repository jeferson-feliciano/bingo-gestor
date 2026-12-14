import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { estadoDaTV } from "@/lib/server/tv";
import { TelaTV } from "./tela-tv";

export const metadata: Metadata = {
  title: "Bingo · TV",
  robots: { index: false, follow: false },
};

export default function PaginaTV({ params }: PageProps<"/tv/[token]">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-slate-950" />}>
      <TV params={params} />
    </Suspense>
  );
}

async function TV({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const estado = await estadoDaTV(token);
  if (!estado) notFound();
  return <TelaTV token={token} estadoInicial={estado} />;
}
