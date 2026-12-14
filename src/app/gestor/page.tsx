import { redirect } from "next/navigation";
import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";

export default function PaginaGestor() {
  return (
    <Suspense fallback={<p className="p-6 text-slate-500">Carregando...</p>}>
      <PainelGestor />
    </Suspense>
  );
}

async function PainelGestor() {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // V1: garante que o usuário tenha uma organização (o primeiro acesso cria e vira admin).
  await supabase.rpc("criar_minha_organizacao", { p_nome: "Minha organização" });

  const { data: eventos } = await supabase
    .from("events")
    .select("id, nome, data, formato, status")
    .order("created_at", { ascending: false });

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 p-6">
      <h1 className="text-2xl font-bold">Painel do gestor</h1>
      <p className="mt-1 text-slate-600">Logado como {user.email}</p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Eventos</h2>
        {!eventos?.length ? (
          <p className="mt-2 text-slate-500">
            Nenhum evento ainda. A criação de eventos e rodadas chega na próxima etapa.
          </p>
        ) : (
          <ul className="mt-2 divide-y rounded-xl border bg-white">
            {eventos.map((e) => (
              <li key={e.id} className="flex justify-between p-4">
                <span className="font-medium">{e.nome}</span>
                <span className="text-sm text-slate-500">Bingo {e.formato}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
