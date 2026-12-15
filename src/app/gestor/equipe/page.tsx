import Link from "next/link";
import { Suspense } from "react";
import { cx } from "@/components/ui";
import { exigirMembro } from "@/lib/server/contexto";
import { AcoesMembro } from "./acoes-membro";
import { FormMembro } from "./form-membro";

export default function PaginaEquipe() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
      <Link href="/gestor" className={cx.voltar}>
        Voltar para eventos
      </Link>
      <h1 className={`${cx.titulo} mt-2`}>Equipe</h1>
      <p className="mt-1 text-apagado">Quem pode entrar no sistema e o que cada pessoa pode fazer.</p>
      <div className="mt-6">
        <Suspense fallback={<p className="text-apagado">Carregando equipe…</p>}>
          <Equipe />
        </Suspense>
      </div>
    </main>
  );
}

async function Equipe() {
  const { db, user, papel, organizationId } = await exigirMembro();
  const { data: membros } = await db
    .from("organization_members")
    .select("user_id, papel, email, created_at")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: true });
  const admin = papel === "admin";

  return (
    <div className="flex flex-col gap-8">
      <ul className={`${cx.painel} divide-y-[1.5px] divide-traco`}>
        {(membros ?? []).map((m) => {
          const eu = m.user_id === user.id;
          return (
            <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="wrap-anywhere font-semibold">
                  {m.email ?? (eu ? user.email : "Sem e-mail")}
                  {eu && <span className="ml-2 text-sm font-normal text-apagado">(você)</span>}
                </p>
                <p className="text-sm text-apagado">{m.papel === "admin" ? "Gestor" : "Ajudante"}</p>
              </div>
              {admin && <AcoesMembro userId={m.user_id} papel={m.papel} eu={eu} />}
            </li>
          );
        })}
      </ul>

      {admin ? (
        <section className={`${cx.painel} p-5 sm:p-6`} aria-labelledby="titulo-adicionar">
          <h2 id="titulo-adicionar" className="mb-6 text-xl font-extrabold tracking-tight">
            Adicionar pessoa
          </h2>
          <FormMembro />
          <p className="mt-6 text-sm text-apagado">
            A pessoa entra em bingo-gestor.vercel.app/login com o e-mail e a senha inicial que você definir.
          </p>
        </section>
      ) : (
        <p className="text-apagado">Só gestores podem adicionar ou remover pessoas da equipe.</p>
      )}
    </div>
  );
}
