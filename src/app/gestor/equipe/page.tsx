import Link from "next/link";
import { Suspense } from "react";
import { cx } from "@/components/ui";
import { exigirMembro } from "@/lib/server/contexto";
import { donoDaOrganizacao } from "@/lib/server/equipe";
import { nomeDeAcesso } from "@/lib/usuario";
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
  const [{ data: membros }, dono] = await Promise.all([
    db
      .from("organization_members")
      .select("user_id, papel, email, usuario, created_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: true }),
    donoDaOrganizacao(db, organizationId),
  ]);
  const admin = papel === "admin";
  const souDono = dono === user.id;

  return (
    <div className="flex flex-col gap-8">
      <ul className={`${cx.painel} divide-y-[1.5px] divide-traco`}>
        {(membros ?? []).map((m) => {
          const eu = m.user_id === user.id;
          return (
            <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="wrap-anywhere font-semibold">
                  {nomeDeAcesso(m.email ?? (eu ? user.email : null), m.usuario) ?? "Sem e-mail"}
                  {eu && <span className="ml-2 text-sm font-normal text-apagado">(você)</span>}
                </p>
                <p className="text-sm text-apagado">
                  {m.user_id === dono ? "Administrador principal" : m.papel === "admin" ? "Gestor" : "Ajudante"}
                  {m.usuario && <span className="ml-2">entra com usuário</span>}
                </p>
              </div>
              {admin && m.user_id !== dono && (
                <AcoesMembro userId={m.user_id} papel={m.papel} eu={eu} podeExcluir={souDono && !eu} />
              )}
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
            A pessoa entra em bingo-gestor.vercel.app/login com o usuário (ou e-mail) e a senha inicial que você
            definir. Depois ela pode trocar a senha em Minha conta.
            {!souDono && " Só o administrador principal pode excluir pessoas da equipe."}
          </p>
        </section>
      ) : (
        <p className="text-apagado">Só gestores podem adicionar pessoas à equipe.</p>
      )}
    </div>
  );
}
